import {randomBytes} from 'node:crypto'
export const publicGame='https://124.70.65.237:8443/epoch/'
export async function registerQA(p){
 await p.click('#register')
 await p.fill('#name','qa'+randomBytes(8).toString('hex'))
 await p.fill('#password',randomBytes(24).toString('hex'))
 await p.click('#submit')
}
