import { createServer } from "node:http";
const P = (ref,name,brand,fam,famName,cat,barcode,price,inStock,unit=null,productType=null,isOriginal=null,published=false) =>
  ({ ref, name, brand, familyCode: fam, familyName: famName, categoryCode: cat, unit, barcode, price, inStock,
     productType, isOriginal, published });
const products = [
  P("OTOHPCF259A","Toner Original (HP CF 259A)- 59A","HP","1000","Originais","1000","192018046771",11850.00,true,"UN","TONER",true,false),
  P("OTOHPW2030A","Toner Original (HP 415A BLACK)","HP","1000","Originais","1000","192018046344",9900.00,true,"UN","TONER",true,false),
  P("OTOHPW2031A","Toner Original (HP 415A Cyan)","HP","1000","Originais","1000","192018046351",12350.00,true,"UN","TONER",true,false),
  P("PTOHPCF217A","Toner Protoner (HP 17 A Preto)","PROTONER","2000","COMPATIVEL","2000",null,2974.14,true,"UN","TONER",false,true),
  P("PTOHPCE285A","Toner Protoner (HP CE285 A Preto)","PROTONER","2000","COMPATIVEL","2000",null,1495.00,true,"UN","TONER",false,true),
  P("PTOHPW1106A","Toner Protoner (HP W 1106A Black)","PROTONER","2000","COMPATIVEL","2000",null,1380.00,true,"UN","TONER",false,true),
  P("OTIHPCNHPL0S70AE","Tinteiro Original (HP 953 XL BLACK)","HP","1000","Originais","1000","725184104183",5547.29,true,"UN","TINTEIRO",true,false),
  P("OTIHP4S6X7PE","Tinteiro Original ( HP 938 YELLOW)","HP","1000","Originais","1000",null,3120.00,true,"UN","TINTEIRO",true,false),
  P("PTIHPCB337HE","Tinteiro Protoner (HP 141 Tricolor)","PROTONER","2000","COMPATIVEL","2000",null,474.14,true,"UN","TINTEIRO",false,true),
  P("PTICCANBC20BK","TINTEIRO COMPATIVEL (CANON BC20 BK)","PROTONER","2000","COMPATIVEL","2000",null,690.00,true,"UN","TINTEIRO",false,false),
  P("PMOULOGITEM171WHIT","MOUSE LOGITECH WIRELESS M171 WIRELESS WHITE","LOGITECH","6000","ACESSÓRIOS","6000",null,1034.49,true,null,"RATO"),
  P("OTICANPGI450BL","Tinteiro Original (Canon PGI-450 BK) Preto","CANON","1000","Originais","1000","4960999904597",1284.48,true,"UN","TINTEIRO"),
  P("PRELOBIOHUAWEBAND3","( 55023002) RELOGIO HUAWEI SmartBands  Pulseiras de Desporto","HUAWEI","6000","ACESSÓRIOS","6000","6901443257959",7284.49,true,null,"ACESSÓRIOS"),
  P("PADAPUSBWIRENC","( TL-WN823N) TP LINK  WIRELESS N- USB ADAPTER  300MBPS","TP-LINK","REDE","REDE","REDE","6935364050696",775.87,true,null,"REDE"),
  P('PMALAPORTRED15"BLU',"(501732) MALA PORT Polaris II Bundle BLUE 15 -MALA+RATO","TARGUS","9000","MALAS E MOCHILAS","9000","3567045017327",1543.11,true,null,"MALAS E MOCHILAS"),
  P("PBATDELLS491","BATERIA FOR LAPTOP DELL S491","DELL","6000","ACESSÓRIOS","6000",null,6360.0,true,null,"BATERIA"),
  P("PLAPHPPROBOOK450","LAPTOP HP PROBOOK 450 G9 i5 16GB 512GB SSD","HP","7101","LAPTOPS","7000","194552781828",89500.0,true,null,"PORTÁTIL"),
  P("PLAPLENOVOTP14","LAPTOP LENOVO THINKPAD T14 GEN3 i7 16GB","LENOVO","7101","LAPTOPS","7000",null,124900.0,false,null,"PORTÁTIL"),
  P("PIMPHP2605DN","IMPRESSORA HP LASERJET COLOR 2605DN","HP","7200","IMPRESSORAS","7000",null,42350.0,true,null,"IMPRESSORA"),
  P("PMONSAMS24F390","MONITOR SAMSUNG 24\" F390 CURVED","SAMSUNG","7104","MONITORES","7000",null,18700.0,true,null,"MONITOR"),
  P("PSMAAPPIP13","SMARTPHONE APPLE IPHONE 13 128GB","APPLE","7301","SMART PHONES","7000",null,168000.0,false,null,"TELEMÓVEL"),
  P("&","Manutenção",null,"1","GERAL","1",null,2500.0,true),
  P("PBAT19V","BATTERY  LAPTOP 19 V. 1.58A",null,"1","GERAL","1",null,3025.86,true,null,"BATERIA"),
  P("PTONKONBIZ227","TONER KONICA-MINOLTA BIZHUB 227","KONICA MINOLTA","2000","COMPATIVEL","2000",null,9850.0,true,null,"TONER",false,false),
];
const categories = [
  { code:"6000", name:"ACESSÓRIOS", products:3062, productsInStock:374, families:[] },
  { code:"1000", name:"Originais", products:805, productsInStock:376, families:[] },
  { code:"7000", name:"INFORMATICA", products:771, productsInStock:85, families:[
    { code:"7101", name:"LAPTOPS", products:48, productsInStock:5 },
    { code:"7200", name:"IMPRESSORAS", products:39, productsInStock:11 },
    { code:"7104", name:"MONITORES", products:18, productsInStock:4 },
    { code:"7301", name:"SMART PHONES", products:54, productsInStock:13 },
    { code:"7102", name:"DESKTOPS", products:12, productsInStock:2 },
  ]},
  { code:"3000", name:"RECICLADOS", products:403, productsInStock:230, families:[] },
  { code:"2000", name:"COMPATIVEL", products:77, productsInStock:68, families:[] },
  { code:"8000", name:"M.ESCRITORIO", products:139, productsInStock:71, families:[] },
  { code:"5000", name:"MERCADORIA-DIVERSOS", products:219, productsInStock:17, families:[] },
  { code:"9000", name:"MALAS E MOCHILAS", products:48, productsInStock:6, families:[] },
  { code:"1", name:"GERAL", products:190, productsInStock:34, families:[] },
  { code:"REDE", name:"REDE", products:10, productsInStock:4, families:[] },
];
const brands = [
  ["HP",1109,180],["SAMSUNG",369,61],["ASTRUM",230,44],["APPLE",149,18],["CANON",143,31],
  ["NGS",108,22],["DELL",83,14],["KONICA MINOLTA",69,12],["ELLIES",67,15],["LENOVO",64,11],
  ["TARGUS",64,13],["LEXMARK",59,9],["BROTHER",46,8],["KINGSTON",39,10],["TP-LINK",38,9],
  ["SONY",36,7],["EPSON",35,6],["LG",35,5],["MICROSOFT",35,12],["LOGITECH",17,6],
].map(([brand,products,productsInStock])=>({brand,products,productsInStock}));

createServer((req,res)=>{
  const url=new URL(req.url,"http://x");
  res.setHeader("content-type","application/json");
  if(url.pathname==="/catalog/categories") return res.end(JSON.stringify(categories));
  if(url.pathname==="/catalog/brands") return res.end(JSON.stringify(brands));
  if(url.pathname==="/catalog/product-types"){
    const m=new Map();
    for(const p of products){
      if(!p.productType) continue;
      const e=m.get(p.productType)??{productType:p.productType,products:0,productsInStock:0,minPrice:Infinity,maxPrice:0};
      e.products++; if(p.inStock) e.productsInStock++;
      e.minPrice=Math.min(e.minPrice,p.price); e.maxPrice=Math.max(e.maxPrice,p.price);
      m.set(p.productType,e);
    }
    const out=[...m.values()].sort((a,b)=>b.productsInStock-a.productsInStock||b.products-a.products);
    return res.end(JSON.stringify(out));
  }
  if(url.pathname==="/branches") return res.end(JSON.stringify([{warehouseCode:"5",name:"Loja Principal",city:"Maputo"}]));
  if(url.pathname==="/health") return res.end(JSON.stringify({status:"ok",databaseLatencyMs:14,productCount:5756}));
  if(url.pathname==="/catalog/products"){
    const q=(url.searchParams.get("q")??"").toLowerCase();
    const cat=url.searchParams.get("category"), fam=url.searchParams.get("family"), br=url.searchParams.get("brand");
    const inStock=url.searchParams.get("inStock")!=="false";
    const ty=url.searchParams.get("type");
    const orig=url.searchParams.get("original");
    const size=Number(url.searchParams.get("pageSize")??24);
    let items=products.filter(p=>
      (!q||p.name.toLowerCase().includes(q)||p.ref.toLowerCase().includes(q)||(p.brand??"").toLowerCase().includes(q))
      &&(!cat||p.categoryCode===cat)&&(!fam||p.familyCode===fam)&&(!br||p.brand===br)&&(!inStock||p.inStock)
      &&(!ty||p.productType===ty)
      &&(orig===null||p.isOriginal===(orig==="true")));
    const sort=url.searchParams.get("sort");
    if(sort==="price_asc") items=[...items].sort((a,b)=>a.price-b.price);
    if(sort==="price_desc") items=[...items].sort((a,b)=>b.price-a.price);
    const page=Number(url.searchParams.get("page")??1);
    const skip=(page-1)*size;
    const slice=items.slice(skip,skip+size);
    return res.end(JSON.stringify({items:slice,page,pageSize:size,hasMore:skip+slice.length<items.length,total:items.length}));
  }
  const m=url.pathname.match(/^\/catalog\/products\/(.+)$/);
  if(m){
    const ref=decodeURIComponent(m[1]);
    const product=products.find(p=>p.ref===ref);
    if(!product){res.statusCode=404;return res.end("{}");}
    return res.end(JSON.stringify({product,availability:[
      {warehouseCode:"5",warehouseName:"Loja Principal",band:product.inStock?"Available":"Unavailable",units:product.inStock?12:0}]}));
  }
  res.statusCode=404;res.end("{}");
}).listen(5000,()=>console.log("mock api on 5000"));
