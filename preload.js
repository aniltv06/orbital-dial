const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('dial', {
  quit:                ()        => ipcRenderer.send('quit'),
  move:                (dx, dy)  => ipcRenderer.send('move', dx, dy),
  resize:              (delta)   => ipcRenderer.send('resize', delta),
  setCompact:          (c)       => ipcRenderer.send('set-compact', c),
  showContextMenu:     ()        => ipcRenderer.send('show-context-menu'),
  setIgnoreMouseEvents:(ignore)  => ipcRenderer.send('set-ignore-mouse', ignore),
  getTheme:            ()        => ipcRenderer.invoke('get-theme'),
  onThemeChange:       (cb)      => ipcRenderer.on('theme-change',      (_, t) => cb(t)),
  onSizeChange:        (cb)      => ipcRenderer.on('size-change',       (_, s) => cb(s)),
  onToggleCompact:     (cb)      => ipcRenderer.on('toggle-compact',    ()     => cb()),
  onVisibility:        (cb)      => ipcRenderer.on('visibility-change', (_, v) => cb(v)),
});
