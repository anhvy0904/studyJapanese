'use client';
import { useState } from 'react';
import { useSessionSnapshot } from './useStudy';

export type Note={saved?:boolean;draft?:string};
type Notes=Record<string,Note>;
export function useNotebook(){
  const [notes,set]=useState<Notes>({});
  const state=useSessionSnapshot('jlptn3:v2:session:grammar:notes',notes,set,(v):v is Notes=>
    !!v&&typeof v==='object'&&!Array.isArray(v)&&Object.values(v).every(n=>n&&typeof n==='object'&&
      (n.draft===undefined||typeof n.draft==='string')&&(n.saved===undefined||typeof n.saved==='boolean')));
  function change(id:string,value:Note){set(old=>({...old,[id]:{...old[id],...value}}));}
  return {...state,notes,change};
}
