export function memberInitials(name:string,locale:string){
 const words=name.trim().split(/\s+/).filter(Boolean);
 const segmenter=typeof Intl.Segmenter==="function"?new Intl.Segmenter(locale,{granularity:"grapheme"}):null;
 return [words[0],words.length>1?words.at(-1):undefined].filter(Boolean).map(word=>segmenter?(Array.from(segmenter.segment(word!))[0]?.segment??""):Array.from(word!)[0]??"").join("").toLocaleUpperCase(locale);
}
