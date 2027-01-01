// Nur lokal: füllt die Test-Insel mit Beispiel-Grundstücken.
import {store} from '../api/_store.js';
const designs=[
 {'0,0':{t:'house'},'1,0':{t:'flowers'},'2,0':{t:'tree'},'0,1':{g:'path'},'1,1':{g:'path'},'2,1':{g:'path'},'3,1':{t:'bench'},'4,4':{g:'water'},'4,5':{g:'water'},'5,4':{t:'bush'},'0,3':{t:'apple'},'5,0':{t:'lamp'},'3,3':{t:'fountain'}},
 {'1,1':{t:'cafe'},'3,1':{t:'palm'},'0,4':{g:'sand'},'1,4':{g:'sand'},'1,5':{t:'swing'},'4,4':{t:'sunflower'},'5,5':{t:'tree'},'2,3':{g:'tiles'},'3,3':{g:'tiles'},'4,2':{t:'mailbox'}},
 {'2,2':{t:'villa'},'0,0':{t:'pine'},'5,0':{t:'pine'},'0,5':{t:'pine'},'5,5':{t:'statue'},'1,4':{g:'field'},'2,4':{g:'field'},'3,4':{g:'field'}},
 {'1,1':{t:'tent'},'3,2':{t:'tree'},'4,4':{t:'flowers'}},
 {'2,2':{t:'shop'},'0,0':{t:'lamp'},'4,1':{t:'bench'},'1,4':{t:'bush'},'4,4':{t:'bush'}},
 {'1,2':{t:'hut'},'4,1':{t:'apple'},'3,4':{g:'water'},'4,4':{g:'water'},'0,5':{t:'fence'},'1,5':{t:'fence'},'2,5':{t:'fence'}},
 {'2,2':{t:'lighthouse'},'0,0':{g:'sand'},'1,0':{g:'sand'},'4,4':{t:'palm'},'5,1':{t:'palm'}},
 {'1,1':{t:'house'},'4,1':{t:'house'},'2,4':{t:'tree'},'3,4':{t:'tree'}},
 {'2,2':{t:'tower'},'0,4':{t:'flowers'},'5,5':{t:'sunflower'}},
 {}, {'3,3':{t:'tent'}},
];
export async function seed(){const db=await store();const names=['Ulf','Maren','Lena','Tom','Jonas','Mia','Kapitän Kai','Oma Gerda','Pierre','Neu','Sam'];const plots=['Sonnenwinkel','Café Meerblick','Villa Seeblick','Zeltplatz','Laden an der Ecke','Hühnerhof','Leuchtturm Nord','Doppelhaus','Turm am Hafen','Sams Ecke','Kleines Glück'];
 for(let k=0;k<designs.length;k++){const {player,plot}=await db.join('seed'+k,names[k],plots[k]);await db.saveTiles(plot.id,player.id,{},designs[k]);for(let h=0;h<(k*3)%7;h++)await db.addHeart(plot.id,'x'+h,'d');}
 await db.event(1,'✨ Maren hat ein Café gebaut');await db.event(3,'❤️ Tom mag Villa Seeblick');}
