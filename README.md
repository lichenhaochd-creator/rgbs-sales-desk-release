# RGBs 业务台

DeepSeek Harness（DSH）插件：在对话里办 RGBs CRM 的事——查客户和邮件、记跟进、做报价和 PI、取 PDF 或 Excel、看客户雷达、写开发信草稿。

这个仓库只放可安装的成品，每个版本一次提交。

## 安装

1. 打开 DSH → 插件（Plugins）→ 添加插件，填下面这个地址：

   ```
   github:lichenhaochd-creator/rgbs-sales-desk-release
   ```

2. 登录 CRM 网页，点右上角的钥匙图标，生成你自己的 Key 并复制。

3. 在 DSH 侧栏打开「RGBs 业务台」，把 Key 填进去，点连接。

Key 是你个人的，和你的 CRM 账号绑定，不要给别人。忘了或丢了，回 CRM 网页同一个地方换一把，旧的立即失效。

## 更新

业务台页面顶部出现「有新版本」时，按提示复制地址，在 DSH 插件页重新添加一次即可（旧版本会被替换），然后重启 DSH。

也可以指定某个版本安装，地址后面加 `#v版本号`，例如：

```
github:lichenhaochd-creator/rgbs-sales-desk-release#v0.19.0
```

## 说明

- 你能办的事和你在 CRM 网页上的权限一致。
- 审批、改价格库需要本人登录 CRM 网页确认。
- 遇到问题找管理员。
