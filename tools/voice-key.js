export async function secret(){
 if(process.env.MIMO_API_KEY)return process.env.MIMO_API_KEY
 if(!process.stdin.isTTY)throw Error('Missing secure terminal')
 const stdin=process.stdin
 stdin.setRawMode(true);stdin.resume()
 console.log('Ready for masked input')
 return new Promise((ok,fail)=>{
  let value=''
  function read(chunk){
   value+=chunk.toString()
   if(!/[\r\n\x03]/.test(value))return
   stdin.off('data',read);stdin.pause();stdin.setRawMode(false)
   if(value.includes('\x03'))return fail(Error('Cancelled'))
   ok(value.trim())
  }
  stdin.on('data',read)
 })
}
