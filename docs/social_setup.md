# 用 Google 登入、收验证码：Jia Kai 照着按

重写于 2026-12-25，照当天的官方文件。按键名字可能会改，找不到就按每一步的链接，它会直接开到那一页。

- 只在 **jk-party** 这个 Supabase project 做。链接打开后如果问哪一个 project，选 jk-party。
- 电脑比较好按。iPhone 也可以，用 Safari。
- **密码和密钥只由你自己贴进 Supabase**，不要贴给 AI、不要截图、不要放进 GitHub。
- 可以只做第 1 步。做完第 1 步就已经不用记密码了。第 2 步给没有 Google 的人，还有忘记密码的人。

| | 要多久 | 朋友看到什么 |
|---|---|---|
| 现在 | | email + 密码。忘记密码要找你 |
| 做完第 1 步 | 约 15 分钟 | 一个大的「用 Google 登入」，按一下就进来 |
| 做完第 2 步 | 约 15 分钟 | 写 email，信里有 6 个数字，打进去就登入 |

---

## 第 1 步：用 Google 登入（约 15 分钟）

### A. 先告诉 Supabase 我们的网址（2 分钟）
1. 打开 https://supabase.com/dashboard/project/_/auth/url-configuration （Authentication → URL Configuration）
2. **Site URL** 贴这条（最后的 `/` 也要），按 Save：
   ```
   https://jiakai0326.github.io/jk-party/
   ```
3. **Redirect URLs** → **Add URL**，贴同一条，按 Save。

✅ 看到这样才对：Site URL 和 Redirect URLs 里面都是这一条。

### B. 在 Supabase 拿一条网址（1 分钟）
1. 打开 https://supabase.com/dashboard/project/_/auth/providers?provider=Google
2. 找 **Callback URL**，按 Copy。这一页先不要关。

✅ 复制到的是 `https://一串字.supabase.co/auth/v1/callback`。

### C. 在 Google 开一个 project（5 分钟）
1. 打开 https://console.cloud.google.com/projectcreate ，用你自己的 Google 登入。
2. **Project name** 写 `JK Party`，按 **Create**。等几秒，上面的 project 名字要选到 JK Party。
3. 打开 https://console.cloud.google.com/auth/overview ，按 **Get started**：
   - **App name**：`JK 派对`　　**User support email**：选你的 email
   - **Audience**：选 **External**（不是 Internal，也不是 Personal）
   - **Contact information**：写你的 email
   - 同意条款，按 **Create**
4. 打开 https://console.cloud.google.com/auth/audience ，按 **Publish app** → **Confirm**。

✅ Publishing status 写着 **In production**。
💡 我们只拿名字和 email，Google 不用审查，也没有 100 人的限制。**不要上传 logo**，上传了可能要审查。
💡 https://console.cloud.google.com/auth/scopes 那页不要加别的权限。只要 `openid`、`email`、`profile`。

### D. 拿两把钥匙（3 分钟）
1. 打开 https://console.cloud.google.com/auth/clients/create
2. **Application type**：选 **Web application**。名字随便。
3. **Authorized JavaScript origins** → Add URI，贴（后面不要有 `/`）：
   ```
   https://jiakai0326.github.io
   ```
4. **Authorized redirect URIs** → Add URI，贴 B 那条 Callback URL。
5. 按 **Create**。

✅ 跳出一个框，有 **Client ID**（最后是 `.apps.googleusercontent.com`）和 **Client secret**。
⚠️ secret 关掉这个框就看不到完整的，先不要关。

### E. 贴回 Supabase（1 分钟）
1. 回到 B 那一页，打开 **Enable Sign in with Google**。
2. **Client IDs** 贴 Client ID，**Client Secret** 贴 secret，按 **Save**。

✅ Providers 那页的 Google 写着 **Enabled**。

### F. 自己先试（1 分钟，不用等 AI）
拿 B 那条 Callback URL，把最后的 `callback` 改成 `authorize?provider=google`，在 Safari 打开。

✅ 看到「选一个 Google 账号」，选了就回到 JK 派对，而且已经登入。
❌ `redirect_uri_mismatch`：D 第 4 小步贴错，再贴一次。Google 说可能要等几分钟才生效。
❌ 跳去奇怪的网址：A 没写好。

选账号那页写的是 `一串字.supabase.co`，不是「JK 派对」，这是正常的。要换成自己的名字要付钱买网址，先不用。

**做完跟 AI 讲「Google 好了」**，AI 打开开关、测过才上线。
官方文件：https://supabase.com/docs/guides/auth/social-login/auth-google

---

## 第 2 步：寄得到信（约 15 分钟）

现在 Supabase 自带的寄信**只寄给 project 团队里面的人**，所以朋友收不到。要接一个真的寄信户口。

| | 用你的 Gmail（**建议，最简单**） | Resend |
|---|---|---|
| 要准备 | 一个 Gmail，开了两步验证 | **一定要自己买的网址**，不然只能寄给你自己 |
| 免费一天几封 | Google 写一天 500 封 | 一天 100 封，一个月 3000 封 |
| 坏处 | 朋友看得到寄件人是你的 Gmail。改了 Google 密码，要重做 A | 要买网址、改 DNS |

有了 Google 登入，要收信的人很少，Gmail 够用。不想给朋友看到自己的 email，就开一个新的 Gmail 专门寄信。

### A. 在 Google 拿「应用程式密码」（3 分钟）
1. 打开 https://myaccount.google.com/signinoptions/twosv ，两步验证要开着。
2. 打开 https://myaccount.google.com/apppasswords ，名字写 `JK Party`，按 **Create**。

✅ 跳出 16 个英文字母。只会给你看一次，先不要关。
❌ 说没有这个设定：两步验证还没开，或者那是公司的 Google 账号，换自己的。

### B. 贴进 Supabase（3 分钟）
打开 https://supabase.com/dashboard/project/_/auth/smtp ，打开 **Enable custom SMTP**，照填：

| 格子 | 贴什么 |
|---|---|
| Sender email | 你的 Gmail |
| Sender name | `JK 派对` |
| Host | `smtp.gmail.com` |
| Port number | `465` |
| Minimum interval per user | `60`（不要改） |
| Username | 你的 Gmail，整个 |
| Password | 刚才 16 个字母，中间不要有空格 |

按 **Save**。
✅ 再打开这页，开关还是开着。

### C. 一小时可以寄几封（1 分钟）
打开 https://supabase.com/dashboard/project/_/auth/rate-limits ，把寄 email 那格从 30 改成 `100`，按 Save。

### D. 数字要 6 个（1 分钟）
打开 https://supabase.com/dashboard/project/_/auth/providers?provider=Email
- **Email OTP Length** 写 `6`。**一定要看，有些 project 一开始是 8，那样 app 就对不上。**
- **Email OTP Expiration** 写 `3600`（一小时）。
- **Secure password change**、**Require current password** 两个都关着，不然忘记密码的人换不到新的。
- **Confirm email** 先不要动，等 G。
- 按 Save。

### E. 改信的内容（3 分钟）
打开 https://supabase.com/dashboard/project/_/auth/templates 。**两封都要改，贴一样的东西**：
- **Magic link or OTP**（来过的人收到这封）
- **Confirm sign up**（第一次来的人收到这封）

**Subject** 贴：
```
JK 派对验证码：{{ .Token }}
```
**Body** 选 Source，全部删掉，贴：
```html
<div style="font-family:-apple-system,'PingFang SC',sans-serif;max-width:420px;margin:0 auto;padding:24px;color:#10204a">
  <p style="font-size:16px;margin:0 0 12px">你的验证码是</p>
  <p style="font-size:36px;font-weight:800;letter-spacing:8px;margin:0 0 16px">{{ .Token }}</p>
  <p style="font-size:15px;line-height:1.6;margin:0 0 12px">回到 JK 派对，把这 6 个数字打进去就登入。一小时内有效，只能用一次。</p>
  <p style="font-size:13px;line-height:1.6;color:#66708c;margin:0">不是你要登入？不用理这封信。不要把数字给别人。</p>
</div>
```
按 Save。

✅ 两封里面都有 `{{ .Token }}`，都**没有** `{{ .ConfirmationURL }}`。
为什么不放链接：有些信箱会自己先打开链接检查，链接就用掉了。而且按链接会开在 Safari，不是主画面的 app。数字两边都能打。

### F. 跟 AI 讲「寄信好了」
AI 打开开关、上线。你用自己另一个 email 试一次：写 email → 收到信 → 打 6 个数字 → 进去。

❌ 收不到：先看垃圾信。再看 https://supabase.com/dashboard/project/_/logs/auth-logs ，写 `535` 就是 B 的密码贴错。

### G. 最后：打开 Confirm email（1 分钟，**F 试过才做**）
回到 D 那一页，打开 **Confirm email**，按 Save。
打开以后，没有人可以再拿别人的 email 开账号（看下面）。

**顺序不要反**：F 还没上线就开，新来的人会卡在「去信箱按链接」，可是信里只有数字。

官方文件：https://supabase.com/docs/guides/auth/auth-smtp 、https://supabase.com/docs/guides/auth/auth-email-passwordless 、https://support.google.com/mail/answer/22839 、https://resend.com/docs/knowledge-base/account-quotas-and-limits

---

## 朋友忘记密码怎么办

| 什么时候 | 怎样做 |
|---|---|
| 第 1 步做好 | 叫他按「用 Google 登入」，选同一个 email。成绩都在 |
| 第 2 步做好 | 他自己按「忘记密码？寄验证码给我」，打数字，换新密码或者不用密码 |
| 两个都还没做 | 你帮他换，看下面 |

**你帮他换**：先确定真的是他本人（用你本来有的 WhatsApp 问他）。打开 https://supabase.com/dashboard/project/_/sql/new ，换掉 email 和新密码两个地方，按 Run：
```sql
with u as (
  update auth.users set encrypted_password = extensions.crypt('新密码最少8个字', extensions.gen_salt('bf')), updated_at = now()
  where email = 'friend@gmail.com' returning id, email
), s as (delete from auth.sessions where user_id in (select id from u))
select email from u;
```
✅ 下面出现他的 email 一行。空的 = email 打错（全部小写）。他每一台手机都要用新密码再登入一次。
**不要在 Users 里面删掉他**，删了名字和成绩会卡在旧的登入那边。

---

## 会不会变成两个账号、成绩分两份

- 先用 email + 密码注册，后来用**同一个 email** 按 Google 或收验证码：Supabase 会自动接成**同一个账号**，成绩不会分开。
- 用**另一个** email：是另一个账号。同一台手机上 app 会先问「这台手机上次用 ji•••@gmail.com 登入，要用回吗」。
- Gmail 有没有点（`jia.kai@` 和 `jiakai@`）对 Google 是同一个信箱，对 Supabase 是两个。照 Google 里面的写法写。
- 写成 `gmial.com` 这种，app 会先问是不是 `gmail.com`。

## 有人抢先拿别人的 email 去注册

**现在有这个风险**：Confirm email 关着，谁都可以写别人的 email 开账号。他看不到那个人的信箱，只是占住了。真的主人注册会看到「这个 email 注册过了」。

| 什么时候 | 真的主人拿不拿得回来 |
|---|---|
| 现在 | 要找你，用上面的 SQL 换密码，对方也会被登出 |
| Google 或验证码打开后 | 可以，自己来。第一次进来 app 问「这个账号是你开的吗」，按「不是我」，旧密码马上没用，别的手机登出，名字自己再写 |
| Confirm email 也打开后（第 2 步 G） | 新的抢不到了。没证明 email 是他的，进不来 |

为什么 app 要问那一次：Confirm email 关着时开的账号，Supabase 当作「已经确认过」，接上 Google 也**不会**自己拿掉旧密码。用密码开过账号的人，每台手机第一次按 Google 会看到一次，按「是我开的」就好。
对方已经登入着的手机，最多一小时才会真的被登出（Supabase 的登入证一小时换一次）。

---

## iPhone 上，每种打开方法会怎样

| 从哪里打开 | Google 登入 | 验证码 |
|---|---|---|
| Safari / Chrome | 可以 | 可以。用苹果自己的「邮件」app 收信，iOS 17 起键盘上面会跳出数字。用 Gmail app 就要自己抄 |
| 加到主画面的 app | 可以，会跳出一个 Google 小窗，好了自己回来（iOS 12.2 起） | 可以。**最稳** |
| WhatsApp / Facebook / Instagram 里面 | **不可以**，Google 从 2021 年起一律挡掉里面的小浏览器。app 会换成大的「用 Safari 打开」 | 可以，可是 Safari 要再登入一次 |

- 「用 Safari 打开」在 iOS 17 起多数可以，有些 app 会挡，Apple 没有正式写。跳不过去的话，app 会教他按右上角 ⋯，链接也先复制好。
- 有些 WhatsApp 开的是 Safari 的小窗，不是里面的小浏览器，那种 Google 可以登入，照常看到 Google 按钮。
- Safari 和主画面的 app 分开存，各要登入一次。成绩是同一份。
- 官方文件：https://developers.google.com/identity/protocols/oauth2/policies 、https://support.google.com/accounts/answer/16668185

## 会不会一直要重新登入
- 平时不会。Supabase 预设登入不会过期。https://supabase.com/docs/guides/auth/sessions
- 没有网络不会把人登出。
- **iPhone 的 Safari 例外**：一个网站连续 7 天没有去按，Safari 会清掉它存在手机里的东西，登入也一起没有。加到主画面的 app 不算。被清掉只是再登入一次，成绩在账号里。https://webkit.org/tracking-prevention/

## 旧成绩怎么接
| 谁 | 怎么接 | 会不会被人冒领 |
|---|---|---|
| 没登入玩过的手机 | 登入后自动接这台手机的号码 | 手机号码没有密码，排行榜的资料里也看得到，所以先登入先得。一个号码只给一个人，一个人最多 6 台 |
| 有旧名字户口的人 | 打旧密码 | 不会，没有密码接不到 |
| 换手机 | 同一个 email 登入就看得到全部 | |

真的有人抢了别人的手机号码：在 SQL Editor 跑 `select pp_admin_free('超级密码', '那个号码');`，再叫本人登入一次。

## 数据库那份
`docs/social_all.sql`（登入和挑战合成一份）在 jk-party 跑过才有账号和挑战。要整个拿掉：`docs/social_undo.sql`，先看里面的警告。
这一次改登入**没有**新的 SQL 要跑。

## 给 AI：打开开关
- Google 好了：`src/auth.js` 的 `AUTH_ON.google = true`。寄信好了：`AUTH_ON.mail = true`。改一个上线一个。
- 验证码的 6 个数字、一小时、60 秒写在 `AU_LEN`、`AU_EXP`、`AU_GAP`，要跟第 2 步 B、D 一样。
- 测试：`t_login`（四种开关）、`t_auth`、`t_try`、`t_on:shell`。假服务器 `test/fake_auth.js` 照 Supabase 原码的规则写（linking.go、external.go、magic_link.go、verify.go、user.go）。
