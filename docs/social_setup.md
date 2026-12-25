# 开登入要按的东西（Jia Kai 看这页）

写于 2026-12-25，照当天的官方文件。按键的名字可能会改，找不到就按每一步下面的链接。

**现在什么都没开**：app 照旧用自己写的名字。下面做完，AI 才把开关打开（登入在 `src/auth.js` 的 `AUTH_ON`，挑战在 `src/chal.js` 的 `CH_ON`）。
**建议**：先开 Google 登入，email 当后备。原因在第 3 步。

只在 **jk-party** 这个 project 做。钱的 app 和公司的 project 不要碰。

## 1. 跑 SQL（5 分钟）
1. 先给 AI 看真的 `jk_login` 长怎样：Supabase → jk-party → **SQL Editor**，跑
   `select pg_get_functiondef('public.jk_login'::regproc);`，把结果贴给 AI。只有函数，没有密码。
   （有了它，手机里还登入着旧户口的人不用再打旧密码。不做也可以，只是他们要打一次。）
2. 打开 `docs/social_all.sql`（登入和挑战合成一份，跑这一份就好），全部复制，贴进 SQL Editor，按 **Run**。
3. 出现 Success 就好。有红字就整段不会生效，截图给 AI。

它只加新的东西，旧的成绩一行都不改。

## 2. 告诉 Supabase 我们的网址（2 分钟）
Supabase → **Authentication → URL Configuration**
1. **Site URL**：写朋友平时打开 app 的那个网址，整条，最后的 `/` 也要。
2. **Redirect URLs** → Add URL：同一条网址，再加一条后面多 `**` 的。

没写的话，Google 登入完会跳去错的地方。
https://supabase.com/docs/guides/auth/redirect-urls

## 3. 选：email 要不要先确认？
Supabase → **Authentication → Sign In / Providers → Email → Confirm email**

| | 开着（原本就是开） | 关掉 |
|---|---|---|
| 朋友要做的 | 去信箱按一下链接 | 写完就进去玩 |
| 寄信 | **一定要先做第 5 步**，不然信寄不到朋友 | 不用寄信 |
| 坏处 | 麻烦一点 | 别人可以拿你的 email 去注册（他看不到你的信箱，但会占住那个 email） |

为什么寄不到：Supabase 自带的寄信只寄给这个 project 团队里面的人，而且一小时最多 2 封。
https://supabase.com/docs/guides/auth/auth-smtp

**建议**：朋友之间玩，先关掉。以后做了第 5 步再开。

## 4. 「用 Google 登入」（15 分钟）
**在 Supabase 先拿一条网址**
1. **Authentication → Sign In / Providers → Google**，复制里面的 **Callback URL**。这页先不要关。

**在 Google**（https://console.cloud.google.com ，用你自己的 Google）
2. 上面选 project → New project，名字写「JK 派对」。
3. 找 **Google Auth Platform**，按 Get started：app 名字、你的 email、**Audience 选 External**。
4. **Audience** 那页按 **Publish app**。没按的话只有你加进名单的人可以登入。
5. **Data Access**：要有 `openid`、`email`、`profile` 三个，别的不要加（加了 Google 要审查）。
6. **Clients → Create client → Web application**：
   - Authorized JavaScript origins：app 网址的前半段，例如 `https://xxx.github.io`（后面不要有东西）
   - Authorized redirect URIs：贴第 1 小步复制的 Callback URL
7. 按 Create，会出现 **Client ID** 和 **Client Secret**。

**回到 Supabase**
8. 把这两个贴进刚才那页，打开 Enable，按 Save。

⚠️ Client Secret 是密码：只贴进 Supabase，不要贴给 AI，不要放进 GitHub。
朋友在 WhatsApp / Facebook / Instagram 里面直接开链接，Google 可能不给登入；app 会叫他用浏览器打开。
https://supabase.com/docs/guides/auth/social-login/auth-google

## 5. 以后才做：真的寄得到信（忘记密码要用）
要有一个自己的网址，再开一个寄信服务的户口，把它给的 host、port、user、password 贴进
**Authentication → Emails → SMTP Settings**。做好后一开始每小时最多 30 封，可以自己调高。
没做之前，app 不会显示「忘记密码」，只写「忘记密码就找 Jia Kai」。
有人忘记：叫 AI 写一行 SQL 帮他换新密码。**不要在 Users 里删掉他的登入**，删了名字和成绩会卡在旧的登入那边。

## 6. 做完跟 AI 讲
「SQL 跑了，网址写了，email 确认【开 / 关】，Google【好了 / 还没】」。AI 打开开关、用两台手机测过才上线。

---

## 会不会一直要重新登入？
- 平时不会。Supabase 预设登入不会过期。https://supabase.com/docs/guides/auth/sessions
- 没有网络不会把人登出。
- **iPhone 的 Safari 例外**：一个网站连续 7 天都没有去按，Safari 会清掉它存在手机里的东西，登入也一起没有。每个星期有玩就不会。
- 加到主画面的 app 不算在这 7 天规矩里。它跟 Safari 是分开存的，所以第一次从主画面打开要再登入一次。
- 被清掉也只是再登入一次，成绩在账号里，不会不见。
  https://webkit.org/tracking-prevention/

## 旧成绩怎么接
| 谁 | 怎么接 | 会不会被人冒领 |
|---|---|---|
| 手机一直玩、没户口的人 | 第一次登入，自动接这台手机的号码 | 手机号码本来就没有密码，排行榜的资料里也看得到。所以是先登入先得，一个号码只给一个人，一个人最多 6 台 |
| 有旧名字户口的人 | 要打旧密码 | 不会，没有密码接不到 |
| 第二台手机 | 用同一个 email 登入，自动加进来 | 同第一行 |

真的有人抢了别人的手机号码：在 SQL Editor 跑 `select pp_admin_free('超级密码', '那个号码');`，再叫本人登入一次。
