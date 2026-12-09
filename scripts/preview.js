/* 微信小程序预览二维码生成脚本
 * 用法：node scripts/preview.js
 * 依赖：已执行 npm run build:weapp（产物在 dist/），且存在 private.key
 */
const fs = require('fs');
const path = require('path');
const ci = require('miniprogram-ci');

const ROOT = path.resolve(__dirname, '..');
const projectConfig = JSON.parse(fs.readFileSync(path.join(ROOT, 'project.config.json'), 'utf8'));
const appid = process.env.WEAPP_APPID || projectConfig.appid;
const keyPath = process.env.WEAPP_KEY_PATH || path.join(ROOT, 'private.key');

if (!appid || appid === 'touristappid') {
  console.error('请先在 project.config.json 中配置真实的微信 AppID（或设置 WEAPP_APPID 环境变量）');
  process.exit(1);
}
if (!fs.existsSync(keyPath)) {
  console.error(`未找到上传密钥：${keyPath}`);
  process.exit(1);
}

(async () => {
  const project = new ci.Project({
    appid,
    type: 'miniProgram',
    projectPath: ROOT,
    privateKeyPath: keyPath,
    ignores: ['node_modules/**/*', '.git/**/*', 'scripts/**/*', '*.log'],
  });

  const result = await ci.preview({
    project,
    desc: '每日清单 - 预览版',
    setting: {
      es6: true,
      es7: true,
      minify: true,
      minifyWXML: true,
      minifyWXSS: true,
      autoPrefixWXSS: true,
    },
    qrcodeFormat: 'terminal',
    qrcodeOutputDest: path.join(ROOT, 'preview-qrcode.png'),
    robot: 1,
  });

  console.log('\n✅ 预览二维码已生成：preview-qrcode.png');
  console.log('主包体积信息：', JSON.stringify(result.subPackageInfo || result.devPackageInfo || {}, null, 2));
})().catch(err => {
  console.error('❌ 生成预览失败：');
  console.error(err && err.message ? err.message : err);
  process.exit(1);
});
