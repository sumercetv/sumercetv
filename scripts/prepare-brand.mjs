import sharp from 'sharp';
import { mkdir,copyFile,access,writeFile,readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const destination='public/brand';
const master='sumerce_tv_logo_hd.png';
await mkdir(destination,{recursive:true});
// Fuente: versión HD del logo (ampliación x4 del original, sin redibujar el diseño). `npm run assets -- <png>` usa otro recorte.
const source=process.argv[2]||master;
try{await access(source);}catch{throw new Error(`Falta ${source}. Ejecuta npm run assets -- <recorte-transparente.png>.`);}
await copyFile(source,`${destination}/logo-cutout.png`);
const originalHash=createHash('sha256').update(await readFile('sumerce_tv_logoeditable.png')).digest('hex');
const input=await sharp(source).trim({threshold:15}).toBuffer();
const {width:sourceWidth,height:sourceHeight}=await sharp(input).metadata();
await sharp(input).resize({width:1000,withoutEnlargement:true}).png({compressionLevel:9}).toFile(`${destination}/logo.png`);
await sharp(input).resize({width:1600,withoutEnlargement:true}).webp({quality:92,alphaQuality:100,smartSubsample:true,effort:6}).toFile(`${destination}/logo.webp`);
const socialLogo=await sharp(input).resize({width:800,height:400,fit:'inside',kernel:'lanczos3'}).toBuffer();
await sharp({create:{width:1200,height:630,channels:4,background:'#F7F9FC'}}).composite([{input:socialLogo,gravity:'centre'}]).png({compressionLevel:9}).toFile(`${destination}/social.png`);
const icon=await sharp(input).resize({width:180,height:180,fit:'contain',kernel:'lanczos3',background:{r:247,g:249,b:252,alpha:1}}).png().toBuffer();
await writeFile(`${destination}/apple-touch-icon.png`,icon);
// ICO con PNG de 32, 48 y 64 px para pestañas normales y pantallas de alta densidad.
const sizes=[32,48,64];
const images=await Promise.all(sizes.map(s=>sharp(input).resize(s,s,{fit:'contain',kernel:'lanczos3',background:{r:247,g:249,b:252,alpha:0}}).png().toBuffer()));
const header=Buffer.alloc(6);header.writeUInt16LE(1,2);header.writeUInt16LE(sizes.length,4);
let offset=6+16*sizes.length;
const entries=sizes.map((s,i)=>{const e=Buffer.alloc(16);e[0]=s;e[1]=s;e.writeUInt16LE(1,4);e.writeUInt16LE(32,6);e.writeUInt32LE(images[i].length,8);e.writeUInt32LE(offset,12);offset+=images[i].length;return e;});
await writeFile('public/favicon.ico',Buffer.concat([header,...entries,...images]));
await writeFile(`${destination}/provenance.json`,JSON.stringify({original:'sumerce_tv_logoeditable.png',original_sha256:originalHash,master,method:'Original de 447 px ampliado x4 con Real-ESRGAN (RealESRGAN_x4plus), que solo afina bordes sin redibujar letras, colores ni relieve. Fondo blanco separado con máscara suavizada (antialias) y sombra exterior semitransparente. Exportaciones con sharp.',sourceWidth,sourceHeight},null,2)+'\n');
console.log(`Logo HD ${sourceWidth}x${sourceHeight}: PNG/WebP, favicon e imagen social preparados. Original sin modificar.`);
