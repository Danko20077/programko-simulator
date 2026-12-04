export const HEROES = ['Skalník','Tonda Sedlík','Dželo Zejňák','Max Vdolík'];
export const ROOMS = ['PC Lab','Art Studio','Science Lab'];
export const format = ms => ms==null?'—':Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+','+String(Math.floor(ms/10)%100).padStart(2,'0');
