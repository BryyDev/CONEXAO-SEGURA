const vm = require('node:vm');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const root = require('node:path').resolve(__dirname, '..') + '/';
let passed = 0;
async function test(name, fn) { await fn(); passed++; console.log('PASS ' + name); }
const read = name => fs.readFileSync(root + name, 'utf8');
function field(value='') { return {value, checked:false, disabled:false, hidden:true, textContent:'', listeners:{}, addEventListener(n,fn){this.listeners[n]=fn;}, setCustomValidity(v){this.validation=v;} }; }
function store(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};}
function login(result, thrown=false){
 const els={email:field(' qa@example.invalid '),lembrar:field(),password:field('synthetic-password'),'status-login-google':field()};
 const google=field(),submit=field(),form=field(); form.action='http://localhost/pages/noticias.html';form.querySelector=()=>submit;
 const calls=[], redirects=[], storage=store();
 const context={URL,URLSearchParams,localStorage:storage,document:{getElementById:id=>els[id],querySelector:s=>s==='form'?form:google},window:{location:{href:'http://localhost/pages/login.html',replace:u=>redirects.push(u)},supabase:{createClient:()=>({auth:{signInWithPassword:async data=>{calls.push(data);if(thrown)throw Error();return result;}}})}}};
 vm.runInNewContext(read('js/login.js'),context);return {els,google,submit,form,calls,redirects,storage};
}
(async()=>{
 await test('Login inválido permanece na página e libera botões',async()=>{const a=login({error:{code:'invalid_credentials'}});await a.form.listeners.submit({preventDefault(){}});assert.equal(a.redirects.length,0);assert.match(a.els['status-login-google'].textContent,/Não foi possível entrar/);assert.equal(a.submit.disabled,false);});
 await test('Sem sessão, não trata resposta como login concluído',async()=>{const a=login({data:{session:null}});await a.form.listeners.submit({preventDefault(){}});assert.equal(a.redirects.length,0);});
 await test('Login válido chama autenticação e só então navega',async()=>{const a=login({data:{session:{user:{id:'account-a'}}}});a.els.lembrar.checked=true;await a.form.listeners.submit({preventDefault(){}});assert.equal(a.calls[0].email,'qa@example.invalid');assert.equal(a.redirects.length,1);assert.equal(a.els.password.value,'');assert.equal(a.storage.getItem('conexao-segura:login-email'),'qa@example.invalid');});
 await test('Falha de rede não navega nem deixa login travado',async()=>{const a=login(null,true);await a.form.listeners.submit({preventDefault(){}});assert.equal(a.redirects.length,0);assert.equal(a.google.disabled,false);assert.match(a.els['status-login-google'].textContent,/conectar/);});
 await test('Dados locais não vazam entre contas ou do legado',()=>{const backend=store(),ctx={window:{}};vm.runInNewContext(read('js/perfil-storage.js'),ctx);backend.setItem('conexao-segura:documento','legacy');const a=ctx.window.criarArmazenamentoPrivado('account-a',()=>backend),b=ctx.window.criarArmazenamentoPrivado('account-b',()=>backend);assert.equal(a.getItem('conexao-segura:documento'),null);a.setItem('conexao-segura:telefone','111');assert.equal(b.getItem('conexao-segura:telefone'),null);assert.equal(ctx.window.criarArmazenamentoPrivado('account-a',()=>backend).getItem('conexao-segura:telefone'),'111');});
 await test('Visitante não persiste rota ou contatos',()=>{const backend=store(),ctx={window:{}};vm.runInNewContext(read('js/perfil-storage.js'),ctx);const a=ctx.window.criarArmazenamentoPrivado(undefined,()=>backend);a.setItem('email','local');assert.equal(a.getItem('email'),'local');assert.equal(ctx.window.criarArmazenamentoPrivado(undefined,()=>backend).getItem('email'),null);});
 await test('Armazenamento bloqueado usa memória sem interromper o formulário',()=>{const ctx={window:{}};vm.runInNewContext(read('js/perfil-storage.js'),ctx);const a=ctx.window.criarArmazenamentoPrivado('account-a',()=>{throw Error()});a.setItem('city','São Paulo');assert.equal(a.getItem('city'),'São Paulo');a.removeItem('city');assert.equal(a.getItem('city'),null);});
 for (const error of [null,{status:429}]) await test('Recuperação trata '+(error?'limite do servidor':'solicitação aceita')+' e usa retorno do mesmo site',async()=>{
  const form=field();form.reportValidity=()=>true;const button=field(),email=field('qa@example.invalid'),status=field();form.querySelector=()=>button;const calls=[];
  const ctx={URL,document:{querySelector:()=>form,getElementById:id=>id==='email'?email:status},window:{location:{href:'https://example.invalid/project/pages/forgot.password.html'},supabase:{createClient:()=>({auth:{resetPasswordForEmail:async(e,o)=>{calls.push([e,o]);return {error};}}})}}};vm.runInNewContext(read('js/forgot.password.js'),ctx);await form.listeners.submit({preventDefault(){}});assert.equal(calls[0][1].redirectTo,'https://example.invalid/project/pages/password.html');assert.equal(button.disabled,false);assert.match(status.textContent,error?/Não foi possível/:/Se houver uma conta/);
 });
 await test('Página de nova senha sem token não libera alteração com sessão prévia',async()=>{
  const status=field(),campos=field(),form=field(),senha=field(),confirmar=field();campos.disabled=true;let updates=0;
  const ids={'status-senha':status,'campos-senha':campos,'nova-senha':senha,'confirmar-senha':confirmar};
  const ctx={URL,URLSearchParams,document:{getElementById:id=>ids[id],querySelector:()=>form},window:{location:{href:'https://example.invalid/pages/password.html'},history:{replaceState(){}},supabase:{createClient:()=>({auth:{getUser:async()=>({data:{user:{id:'a'}}}),updateUser:async()=>{updates++;}}})}}};
  await vm.runInNewContext(read('js/password.js'),ctx);await form.listeners.submit({preventDefault(){}});assert.equal(campos.disabled,true);assert.equal(updates,0);assert.match(status.textContent,/inválido ou expirado/);
 });
 await test('Meus posts compartilha o cliente e consulta a API com a sessão atual',async()=>{
  const painel=field(),lista=field(),status=field(),mais=field(),atualizar=field();lista.replaceChildren=()=>{};
  const ids={'meus-posts':painel,'meus-posts-lista':lista,'meus-posts-status':status,'meus-posts-mais':mais,'meus-posts-atualizar':atualizar};
  const calls=[]; const cliente={auth:{getUser:async()=>({data:{user:{id:'a'}}}),onAuthStateChange(){}},rpc:async(n,p)=>{calls.push([n,p]);return {data:[]};}};
  vm.runInNewContext(read('js/meus-posts.js'),{window:{clientePerfil:cliente},document:{getElementById:id=>ids[id]},console,Intl,setTimeout});
  atualizar.listeners.click(); await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls[0][0],'minhas_publicacoes');assert.equal(calls[0][1].pagina,0);assert.match(status.textContent,/ainda não publicou/);
 });
 console.log(passed+' testes passaram. Sem chamadas reais, contas ou mensagens criadas.');
})().catch(e=>{console.error(e);process.exitCode=1});
