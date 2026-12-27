const host=process.env.SUPABASE_URL
const apikey=process.env.SUPABASE_PUBLISHABLE_KEY
async function call(path,data,token){
  const response=await fetch(host+path,{method:'POST',headers:{apikey,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data)})
  if(!response.ok)throw Error()
  return response.json()
}
const login=async credentials=>(await call('/auth/v1/token?grant_type=password',credentials)).access_token
export default async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store')
  const fail=code=>res.status(code).json({error:true})
  if(!['GET','POST'].includes(req.method))return fail(405)
  if(req.method==='POST'&&!req.headers['content-type']?.startsWith('application/json'))return fail(415)
  try{
    let token=req.headers.authorization?.match(/^Bearer (.+)$/)?.[1]
    const body=req.body||{}
    if(body.login){
      const session=await login({email:body.login.email,password:body.login.password})
      await call('/rest/v1/rpc/retzef_api',{},session)
      return res.json({token:session})
    }
    if(req.headers['x-intake-secret']){
      const env=process.env
      if(!env.INTAKE_SECRET||env.INTAKE_SECRET.length<32||req.headers['x-intake-secret']!==env.INTAKE_SECRET||!body.messageId||req.method!=='POST')return fail(403)
      token=await login({email:env.INTAKE_EMAIL,password:env.INTAKE_PASSWORD})
      return res.json(await call('/rest/v1/rpc/retzef_api',{payload:{messageId:body.messageId,name:body.name,type:body.type}},token))
    }
    if(!token)return fail(401)
    const result=await call('/rest/v1/rpc/retzef_api',req.method==='GET'?{}:{payload:body},token)
    return res.json(result)
  }catch{return fail(403)}
}
