# SmartLink V1

这是 SmartLink 的可分享 MVP 网页。公开页面包含首页、商品目录、商品详情、购买咨询、合作商家和创始人经营后台。

当前可分享预览：[SmartLink V1 预览](https://raw.githack.com/time5201314/tian/main/index.html)

GitHub Pages 已启用，正式地址为 `https://time5201314.github.io/tian/`。每次推送到 `main` 后，工作流会自动更新网页。

## 当前数据架构

- `data/products.json` 与 `data/merchants.json` 是演示目录，真实供应商资料尚待核实。
- `cloud-config.js` 指向 SmartLink Supabase 项目。当前项目尚未开放网页所需的数据库权限，因此公开页处于目录预览状态，购买咨询会暂停提交。
- `supabase-schema.sql` 提供六张核心表、RLS 策略和对应数据库权限定义。云端权限尚未应用。
- 经营后台使用 Supabase Auth。网页不开放公开注册，只有项目中预先开通的创始人账号可以登录。

## 发布到 GitHub Pages

1. 仓库保持公开。
2. GitHub Pages 使用 `GitHub Actions` 来源。
3. 页面地址是 `https://time5201314.github.io/tian/`。

## 云端权限状态

Supabase 项目地址和 publishable key 已配置。数据库权限需要项目所有者单独决定是否开放。未开放时，网站仅显示演示目录，购买咨询不会写入云端。

开放前台目录读取和购买线索提交后，仍需在 Supabase Authentication 中预先添加创始人账号，再用该邮箱接收一次性登录链接。后台登录不会自动创建新账号。

