import type { KernelSpec, ServerConnection } from '@jupyterlab/services';
import { BaseManager, KernelSpecManager } from '@jupyterlab/services';

import type { IKernelSpecs } from '@jupyterlite/services';
import { KernelSpecs, LiteKernelSpecClient } from '@jupyterlite/services';

import type { ISignal } from '@lumino/signaling';
import { Signal } from '@lumino/signaling';

export class HybridKernelSpecManager
  extends BaseManager
  implements KernelSpec.IManager
{
  constructor(options: HybridKernelSpecManager.IOptions) {
    super(options);
    this._kernelSpecManager = new KernelSpecManager({
      serverSettings: options.serverSettings
    });
    const { kernelSpecs, serverSettings } = options;
    const kernelSpecAPIClient = new LiteKernelSpecClient({
      kernelSpecs,
      serverSettings
    });
    this._liteKernelSpecManager = new KernelSpecManager({
      kernelSpecAPIClient,
      serverSettings
    });
    // lite kernels specs may be added late in the plugin activation process
    kernelSpecs.changed.connect(() => {
      this.refreshSpecs();
    });
  }

  /**
   * A signal emitted when there is a connection failure.
   */
  get connectionFailure(): ISignal<this, Error> {
    return this._connectionFailure;
  }

  /**
   * Test whether the manager is ready.
   */
  get isReady(): boolean {
    return this._isReady;
  }

  /**
   * A promise that fulfills when the manager is ready.
   */
  get ready(): Promise<void> {
    return this._ready;
  }

  /**
   * Get the kernel specs.
   */
  get specs(): KernelSpec.ISpecModels | null {
    return this._specs;
  }

  /**
   * A signal emitted when the specs change.
   */
  get specsChanged(): ISignal<this, KernelSpec.ISpecModels> {
    return this._specsChanged;
  }

  /**
   * Force a refresh of the specs from the server.
   */
  async refreshSpecs(): Promise<void> {
    await this._kernelSpecManager.refreshSpecs();
    await this._liteKernelSpecManager.refreshSpecs();
    const newSpecs = this._kernelSpecManager.specs;
    const newLiteSpecs = this._liteKernelSpecManager.specs;
    if (!newSpecs && !newLiteSpecs) {
      return;
    }
    const specs: KernelSpec.ISpecModels = {
      default: newSpecs?.default ?? newLiteSpecs?.default ?? '',
      kernelspecs: {
        ...newSpecs?.kernelspecs,
        ...newLiteSpecs?.kernelspecs
      }
    };
    this._specs = specs;
    this._specsChanged.emit(specs);
  }

  private _kernelSpecManager: KernelSpec.IManager;
  private _liteKernelSpecManager: KernelSpec.IManager;
  private _isReady = false;
  private _connectionFailure = new Signal<this, Error>(this);
  private _ready: Promise<void> = Promise.resolve(void 0);
  private _specsChanged = new Signal<this, KernelSpec.ISpecModels>(this);
  private _specs: KernelSpec.ISpecModels | null = null;
}

export namespace HybridKernelSpecManager {
  /**
   * The options used to initialize a kernel spec manager.
   */
  export interface IOptions {
    /**
     * The in-browser kernel specs.
     */
    kernelSpecs: IKernelSpecs;

    /**
     * The server settings.
     */
    serverSettings?: ServerConnection.ISettings;
  }
}

/**
 * In-browser kernel specs that rename xeus wasm kernels on registration so
 * they don't clash with server kernels of the same name (e.g. xpython), and
 * both appear in the Launcher and route to the right manager.
 */
export class HybridLiteKernelSpecs extends KernelSpecs {
  register(options: KernelSpecs.IKernelOptions): void {
    const { spec, create } = options;
    if (!spec || !HybridLiteKernelSpecs.isXeusLiteSpec(spec)) {
      return super.register(options);
    }
    super.register({
      spec: {
        ...spec,
        name: `${spec.name}-lite`,
        display_name: `${spec.display_name} (lite)`
      },
      create
    });
  }
}

export namespace HybridLiteKernelSpecs {
  /**
   * Whether a spec was registered by @jupyterlite/xeus-extension, which adds
   * an `envName` (the xeus environment name) to each spec it registers.
   */
  export function isXeusLiteSpec(spec: KernelSpec.ISpecModel): boolean {
    return typeof (spec as { envName?: unknown }).envName === 'string';
  }
}
