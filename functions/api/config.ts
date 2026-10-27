import{publicConfig}from'../../server/platform';export const onRequestGet=({env}:any)=>Response.json(publicConfig(env),{headers:{'Cache-Control':'no-store'}});
