'use strict'
const path = require('path')
const defaultSettings = require('./src/settings.js')

function resolve(dir) {
  return path.join(__dirname, dir)
}

const CompressionPlugin = require('compression-webpack-plugin')

const name = process.env.VUE_APP_TITLE || '芋道管理系统' // 网页标题

const port = process.env.port || process.env.npm_config_port || 80 // 端口
const proxyTarget = process.env.VUE_APP_PROXY_TARGET || 'http://localhost:48080'

// vue.config.js 配置说明
//官方vue.config.js 参考文档 https://cli.vuejs.org/zh/config/#css-loaderoptions
// 这里只列一部分，具体配置参考文档
module.exports = {
  // 部署生产环境和开发环境下的URL。
  // 默认情况下，Vue CLI 会假设你的应用是被部署在一个域名的根路径上
  // 例如 https://www.ruoyi.vip/。如果应用被部署在一个子路径上，你就需要用这个选项指定这个子路径。例如，如果你的应用被部署在 https://www.ruoyi.vip/admin/，则设置 baseUrl 为 /admin/。
  publicPath: process.env.PUBLIC_PATH ? process.env.PUBLIC_PATH : '/',
  // 在npm run build 或 yarn build 时 ，生成文件的目录名称（要和baseUrl的生产环境路径一致）（默认dist）
  outputDir: 'dist',
  // 用于放置生成的静态资源 (js、css、img、fonts) 的；（项目打包之后，静态资源会放在这个文件夹下）
  assetsDir: 'static',
  // 是否开启eslint保存检测，有效值：ture | false | 'error'
  lintOnSave: process.env.NODE_ENV === 'development',
  // 如果你不需要生产环境的 source map，可以将其设置为 false 以加速生产环境构建。
  productionSourceMap: false,
  // Markmap 0.18 使用空值合并等现代语法，Vue CLI 4 / Webpack 4 需要先转译依赖源码。
  transpileDependencies: [/@vscode[\\/]markdown-it-katex/, /markmap-(common|lib|toolbar|view)/, /tyme4ts/, /@wangeditor-next/, /snabbdom/],
  // webpack-dev-server 相关配置
  devServer: {
    host: '0.0.0.0',
    port: port,
    open: true,
    proxy: {
      // detail: https://cli.vuejs.org/config/#devserver-proxy
      ['/proxy-api']: {
        // Keep the existing local default while allowing isolated BPM smoke
        // runs to point at their own gateway. Without this override the dev
        // server silently talks to the shared 48080 instance even when
        // VUE_APP_PROXY_TARGET is supplied at startup.
        target: proxyTarget,
        // target: `http://api-dashboard.yudao.iocoder.cn`,
        changeOrigin: true,
        pathRewrite: {
          ['^' + process.env.VUE_APP_BASE_API]: ''
        }
      }
    },
    disableHostCheck: true
  },
  css: {
    loaderOptions: {
      sass: {
        sassOptions: { outputStyle: "expanded" }
      }
    }
  },
  configureWebpack: {
    name: name,
    resolve: {
      alias: {
        '@': resolve('src'),
        // 强制所有依赖使用同一份 vue，避免 @form-create/designer 自带的 vue 2.7.16
        // 与项目的 vue 2.7.14 产生两份实例，导致 Composition API（getCurrentInstance）失效
        'vue$': resolve('node_modules/vue/dist/vue.runtime.esm.js'),
        // markdown-it 的 CommonJS 构建在 Webpack 4 中会误取 linkify-it 的 ESM namespace，
        // 导致 Markmap 初始化时报 “LinkifyIt is not a constructor”。固定到 CJS 构造函数入口。
        'linkify-it$': resolve('node_modules/linkify-it/build/index.cjs.js')
      }
    },
    plugins: [
      // http://doc.ruoyi.vip/ruoyi-vue/other/faq.html#使用gzip解压缩静态文件
      new CompressionPlugin({
        cache: false,                   // 不启用文件缓存
        test: /\.(js|css|html)?$/i,     // 压缩文件格式
        filename: '[path].gz[query]',   // 压缩后的文件名
        algorithm: 'gzip',              // 使用gzip压缩
        minRatio: 0.8                   // 压缩率小于1才会压缩
      })
    ],
  },
  chainWebpack(config) {
    // Webpack 4 无法解析 Three.js 和 Mediabunny 的新语法
    config.module.rule('director').test(/\.m?js$/).include.add(resolve('node_modules/three/build'))
      .add(resolve('node_modules/mediabunny/dist/bundles')).end()
      .use('babel-loader').loader('babel-loader').options({
        configFile: false,
        babelrc: false,
        presets: [['@babel/preset-env', { targets: { chrome: '75' }, modules: false }]]
      })

    // AJ 报表通过浏览器加载外部 ESM，避免开发环境将 import(url) 转为 require
    config.module.rule('js').exclude.add(resolve('src/views/report/ajreport/document/utils/browser-import.js'))

    config.plugins.delete('preload') // TODO: need test
    config.plugins.delete('prefetch') // TODO: need test

    // set svg-sprite-loader
    config.module
      .rule('svg')
      .exclude.add(resolve('src/assets/icons'))
      .end()
    config.module
      .rule('icons')
      .test(/\.svg$/)
      .include.add(resolve('src/assets/icons'))
      .end()
      .use('svg-sprite-loader')
      .loader('svg-sprite-loader')
      .options({
        symbolId: 'icon-[name]'
      })
      .end()

    config
      .when(process.env.NODE_ENV !== 'development',
        config => {
          config
            .plugin('ScriptExtHtmlWebpackPlugin')
            .after('html')
            .use('script-ext-html-webpack-plugin', [{
            // `runtime` must same as runtimeChunk name. default is `runtime`
              inline: /runtime\..*\.js$/
            }])
            .end()
          config
            .optimization.splitChunks({
              chunks: 'all',
              cacheGroups: {
                libs: {
                  name: 'chunk-libs',
                  test: /[\\/]node_modules[\\/]/,
                  priority: 10,
                  chunks: 'initial' // only package third parties that are initially dependent
                },
                elementUI: {
                  name: 'chunk-elementUI', // split elementUI into a single package
                  priority: 20, // the weight needs to be larger than libs and app or it will be packaged into libs or app
                  test: /[\\/]node_modules[\\/]_?element-ui(.*)/ // in order to adapt to cnpm
                },
                commons: {
                  // 不设固定 name，避免固定公共包合并无关的重组件
                  test: resolve('src/components'), // can customize your rules
                  minChunks: 3, //  minimum common number
                  priority: 5,
                  reuseExistingChunk: true
                }
              }
            })
          config.optimization.runtimeChunk('single'),
          {
             from: path.resolve(__dirname, './public/robots.txt'), //防爬虫文件
             to: './', //到根目录下
          }
        }
      )
  }
}
