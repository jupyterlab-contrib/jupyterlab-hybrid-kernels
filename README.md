# jupyterlab-hybrid-kernels

[![Extension status](https://img.shields.io/badge/status-draft-critical 'draft')](https://jupyterlab-contrib.github.io/)
[![Github Actions Status](https://github.com/jupyterlab-contrib/jupyterlab-hybrid-kernels/workflows/Build/badge.svg)](https://github.com/jupyterlab-contrib/jupyterlab-hybrid-kernels/actions/workflows/build.yml)

Use in-browser (JupyterLite) and regular Jupyter kernels together in JupyterLab and Jupyter Notebook.

https://github.com/user-attachments/assets/a6028cce-e613-479c-b56f-d090810e7638

> [!WARNING]
> This extension is in early development and should be considered experimental.

## Requirements

- JupyterLab >= 4.6.0 or Jupyter Notebook >= 7.6.0

## Install

To install the extension:

```bash
pip install jupyterlab-hybrid-kernels
```

Currently, you also need to install the latest releases of JupyterLab or Jupyter Notebook to use this extension:

```bash
pip install jupyterlab>=4.6.0 notebook>=7.6.0
```

By default, installing JupyterLab or Jupyter Notebook will also install `ipykernel` as the default kernel for Python.

For in-browser kernels, you will need to install one of the available JupyterLite kernels. For example, to install the Pyodide kernel:

```bash
pip install jupyterlite-pyodide-kernel
```

## Usage

This extension lets you use in-browser kernels (like Pyodide) and regular Jupyter kernels together in JupyterLab and Jupyter Notebook.

> [!NOTE]
> While regular Jupyter kernels can be used across tabs and persist after reloading the page, in-browser kernels are only available on the page or browser tab where they were started, and destroyed on page reload.

### File system access from in-browser kernels

In-browser kernels like Pyodide (via `jupyterlite-pyodide-kernel`) can access the files shown in the JupyterLab file browser.

To enable this, you need to set additional HTTP headers when serving the JupyterLab instance, for example in a jupyter_server_config.py file:

```python
c.ServerApp.tornado_settings = {
  "headers": {
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Embedder-Policy": "require-corp"
  }
}
```

Then start JupyterLab with:

```bash
jupyter lab --config jupyter_server_config.py
```

## Uninstall

To remove the extension, execute:

```bash
pip uninstall jupyterlab-hybrid-kernels
```

## Contributing

If you would like to contribute to this extension, please refer to the [Contributing Guide](CONTRIBUTING.md).
