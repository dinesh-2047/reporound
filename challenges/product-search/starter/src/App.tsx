import React,{useEffect,useMemo,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {createSearch} from './search.js'
type State={items:string[],loading:boolean,error:string}
function Store(){
 const [state,set]=useState<State>({items:[],loading:false,error:''})
 const control=useMemo(()=>createSearch(async(q:string,p:number)=>{
   await new Promise(r=>setTimeout(r,q.length<3?700:100))
   if(q==='offline')throw Error('Offline')
   return Array.from({length:5},(_,i)=>q+' model '+((p-1)*5+i+1))
 },set),[])
 useEffect(()=>()=>control.dispose(),[control])
 return <main style={{fontFamily:'system-ui',padding:20}}><h2>Product search</h2>
 <input placeholder="Search products" onChange={e=>control.search(e.target.value)}/>
 <p>{state.loading?'Loading…':state.error}</p>
 {state.items.map(x=><p key={x}>{x}</p>)}<button onClick={()=>control.more()}>Load more</button></main>
}
createRoot(document.getElementById('root')!).render(<Store/>)
