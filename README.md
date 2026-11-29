# 接单页 / 作品集

这是你的网站在线版本，网址：**https://wenzi-photo.github.io**

页面只有一个文件 `index.html`，用浏览器打开就能看效果。

## 改内容

用 Code（VS Code）或「文本编辑」打开 `index.html`，直接改中文文字就行：

- 标题下面的「蚊子 · 单人婚礼跟拍」——改成你想用的称呼
- 价格区里的 2180、1000、1180——按你的实际标准改
- 「微信 / 电话：待填」——换成你的微信号或手机号，两处都要改（大字和下面的占位说明）
- 底部的「茂名 · 高州 · 化州 · 电白」——按你实际跑的区域改

改完保存，回到 GitHub Desktop 提交并 Push，等 1 分钟左右网站就更新了。

## 换成你的真实照片

1. 把照片放进仓库的 `images` 文件夹，文件名用英文或数字，比如 `01.jpg`（中文文件名在网页上容易乱码）。
2. 打开 `index.html`，找到 `<div class="ph">作品图 01</div>` 这一段。
3. 把整个 `<div class="ph">作品图 01</div>` 换成：

```html
<div class="ph" style="background:url('images/01.jpg') center/cover no-repeat;"></div>
```

4. 上面那张大图同理，找到 `<div class="hero">作品主图 · 待替换</div>`，换成：

```html
<div class="hero" style="background:url('images/hero.jpg') center/cover no-repeat;"></div>
```

照片建议：竖版 3:4 或 4:5，单张压到 500KB 以内，横版那张主图用 1200 像素宽就够了。手机拍的原图动辄 5MB，直接放会让页面加载很慢。

## 注意

- 页面上别放客户真实姓名，用了要经过新人同意。
- 国内直接访问 github.io 有时会比较慢，发客户前自己先用手机 4G 打开试一次。
