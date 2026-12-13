// Actual pure modules used by the existing isolated component/route fixtures.
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function load(file){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports});return exports;}
exports.roles=load('src/lib/roles.ts');
exports.adminUi=load('src/content/admin-management.ts');

exports.contributionCategories=load('src/content/contribution-categories.ts');
