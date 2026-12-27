// 用线上那份（index.html）跑别的测试，看红的是不是本来就红：t_sm3old:<测试名>
const n = process.argv[2]; process.env.HTML = require('path').join(__dirname, '..', 'index.html'); process.argv.splice(2, 1); require('./' + n + '.js');
