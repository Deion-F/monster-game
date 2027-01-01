// Every card of a look, drawn with the pen of its material: clay-pen.js, paper-pen.js or glass-pen.js
const SUITS=['hearts','diamonds','clubs','spades'];
module.exports=pen=>{
 const suits=Object.fromEntries(SUITS.map(s=>[s,require('./'+s)(pen)])),{fusion}=require('./fusion')(pen,suits);
 // some pens set the scene by suit and number
 const turn=(suit,rank)=>{if(pen.now){pen.now.suit=suit;pen.now.rank=rank}};
 return {single:(suit,rank)=>{turn(suit,rank);return suits[suit][rank]()},fusion:(strong,weak)=>{turn(strong.suit,strong.value);return fusion(strong,weak)}};
};
