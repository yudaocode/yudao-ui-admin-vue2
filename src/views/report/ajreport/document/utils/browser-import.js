// 资源地址由部署配置和清单决定，完整性校验见 univer-runtime。
export function loadBrowserModule(url) {
  return import(/* webpackIgnore: true */ url)
}
