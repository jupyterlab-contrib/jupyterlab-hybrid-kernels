import type { ServerConnection, Session } from '@jupyterlab/services';
import { SessionAPI } from '@jupyterlab/services';
import type {
  IKernelClient,
  IKernelSpecs,
  LiteKernelClient
} from '@jupyterlite/services';
import { LiteSessionClient } from '@jupyterlite/services';

type Backend = 'server' | 'lite';

/**
 * A session API client that routes each request to either the Jupyter Server
 * or the in-browser (lite) session client. Changing a session's kernel to one
 * of the other kind moves the session to the other backend, keeping the
 * original session id visible to the frontend.
 */
export class HybridSessionAPIClient implements Session.ISessionAPIClient {
  constructor(options: HybridSessionAPIClient.IOptions) {
    const { kernelClient, kernelSpecs, serverSettings } = options;
    this._kernelSpecs = kernelSpecs;
    this._serverClient = new SessionAPI.SessionAPIClient({ serverSettings });
    this._liteClient = new LiteSessionClient({
      serverSettings,
      kernelClient: kernelClient as LiteKernelClient
    });
  }

  get serverSettings(): ServerConnection.ISettings {
    return this._serverClient.serverSettings;
  }

  async listRunning(): Promise<Session.IModel[]> {
    const [server, lite] = await Promise.all([
      this._serverClient.listRunning(),
      this._liteClient.listRunning()
    ]);
    return (
      [...server, ...lite]
        // Hide an old session that is in the middle of being replaced.
        .filter(model => {
          const alias = this._aliases.get(model.id);
          return !alias || alias.id === model.id;
        })
        .map(model => this._toPublic(model))
    );
  }

  async getModel(id: string): Promise<Session.IModel> {
    const target = await this._resolve(id);
    const model = await this._client(target.backend).getModel(target.id);
    return this._toPublic(model);
  }

  async startNew(options: Session.ISessionOptions): Promise<Session.IModel> {
    const backend = this._backendForKernel(options.kernel?.name);
    return this._client(backend).startNew(options);
  }

  async shutdown(id: string): Promise<void> {
    const target = await this._resolve(id);
    await this._client(target.backend).shutdown(target.id);
    this._aliases.delete(id);
  }

  async update(
    model: Parameters<Session.ISessionAPIClient['update']>[0]
  ): Promise<Session.IModel> {
    const publicId = model.id;
    const current = await this._resolve(publicId);
    const kernelName = model.kernel?.id ? undefined : model.kernel?.name;
    const backend = kernelName
      ? this._backendForKernel(kernelName)
      : current.backend;

    if (backend === current.backend) {
      const updated = await this._client(backend).update({
        ...model,
        id: current.id
      });
      return this._toPublic(updated);
    }

    // Kernel of the other kind: start a session in the other backend, then
    // shut down the old one, keeping the public id unchanged.
    const old = await this._client(current.backend).getModel(current.id);
    const created = await this._client(backend).startNew({
      path: model.path ?? old.path,
      name: model.name ?? old.name,
      type: model.type ?? old.type,
      kernel: { name: kernelName }
    });
    this._aliases.set(publicId, { backend, id: created.id });
    await this._client(current.backend).shutdown(current.id);
    return { ...created, id: publicId };
  }

  private _backendForKernel(name: string | undefined): Backend {
    return name && this._kernelSpecs.specs?.kernelspecs[name]
      ? 'lite'
      : 'server';
  }

  private _client(backend: Backend): Session.ISessionAPIClient {
    return backend === 'lite' ? this._liteClient : this._serverClient;
  }

  private async _resolve(
    publicId: string
  ): Promise<{ backend: Backend; id: string }> {
    const alias = this._aliases.get(publicId);
    if (alias) {
      return alias;
    }
    const lite = await this._liteClient.listRunning();
    const isLite = lite.some(model => model.id === publicId);
    return { backend: isLite ? 'lite' : 'server', id: publicId };
  }

  private _toPublic(model: Session.IModel): Session.IModel {
    for (const [publicId, target] of this._aliases) {
      if (target.id === model.id) {
        return { ...model, id: publicId };
      }
    }
    return model;
  }

  private _kernelSpecs: IKernelSpecs;
  private _serverClient: Session.ISessionAPIClient;
  private _liteClient: LiteSessionClient;
  // public (frontend) session id -> backend and real session id
  private _aliases = new Map<string, { backend: Backend; id: string }>();
}

export namespace HybridSessionAPIClient {
  export interface IOptions {
    kernelClient: IKernelClient;
    kernelSpecs: IKernelSpecs;
    serverSettings?: ServerConnection.ISettings;
  }
}
