# SmartLink V1

这是 SmartLink 的可分享 MVP 网页。公开页面包含首页、商品目录、商品详情、购买咨询、合作商家和创始人经营后台。\n\n当前可分享预览：[SmartLink V1 预览](https://raw.githack.com/time5201314/tian/main/index.html)

## 当前数据架构

- 商品和商家目录保存在 `data/products.json` 与 `data/merchants.json`，可以直接部署到 GitHub Pages。
- `cloud-config.js` 预留 Supabase URL 和匿名 Key。配置后，购买咨询会写入云端 `leads` 表。
- `supabase-schema.sql` 提供六张核心表和最小 RLS 策略。
- 未配置 Supabase 时，购买咨询会进入当前浏览器的本地演示存储，方便先验收页面流程。

## 发布到 GitHub Pages

1. 将仓库设置为公开。
2. 在仓库 Settings 的 Pages 中选择 `Deploy from a branch`、`main` 和 `/ (root)`。
3. 页面地址通常是 `https://time5201314.github.io/tian/`。

## 接入云端线索

1. 在 Supabase 创建项目。
2. 打开 SQL Editor，执行 `supabase-schema.sql`。
3. 在 Project Settings / API 复制 Project URL 和 anon public key。
4. 填入 `cloud-config.js`。
5. 重新发布网页。

生产环境还应为经营后台接入 Supabase Auth，并把商品审核、订单和佣金操作限制到已登录的创始人账号。

