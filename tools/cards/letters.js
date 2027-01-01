const L={J:'M8 0V8C8 13 0 13 0 8',O:'M4.5 0C-1.5 0-1.5 12 4.5 12C10.5 12 10.5 0 4.5 0Z',K:'M0 0V12M9 0L1 6.5L9 12',E:'M8.5 0H0V12H8.5M0 6H7',R:'M0 12V0H4.5C10.5 0 10.5 6.4 4.5 6.4H0M4 6.4L9 12'};
/** JOKER down the corner, one letter under the other, as lines */
module.exports=(x,y,k,step,attrs)=>[...'JOKER'].map((c,i)=>`<path transform="translate(${x-4.5*k} ${y+i*step}) scale(${k})" d="${L[c]}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${attrs}/>`).join('');
