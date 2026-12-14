// Original schematic anatomy diagrams. Each <g class="s"> is one step (for highlighting and the drawing video).
(function(){
const L=(x,y,t,a)=>`<text x="${x}" y="${y}" class="lb"${a?` text-anchor="${a}"`:''}>${t}</text>`;
const BODY=`<circle cx="150" cy="40" r="20"/><path d="M150 60 V70 M125 75 Q150 68 175 75 L180 160 Q150 170 120 160 Z"/>`;
const ARMS=`<path d="M125 78 L105 150 L100 190 M175 78 L195 150 L200 190"/><path d="M95 190 q5 12 10 0 M195 190 q5 12 10 0"/>`;
const LEGS=`<path d="M128 162 L125 230 L122 285 M172 162 L175 230 L178 285 M140 165 L148 285 M160 165 L152 285"/><path d="M112 288 H148 M152 288 H188"/>`;
window.FIGS={
pos:`<g class="s">${BODY}</g>
<g class="s">${ARMS}<circle cx="100" cy="196" r="3" class="dot"/><circle cx="200" cy="196" r="3" class="dot"/>${L(60,205,'palm')}${L(240,205,'palm','end')}</g>
<g class="s">${LEGS}</g>
<g class="s">${L(30,30,"Patient's RIGHT")}${L(270,30,"Patient's LEFT",'end')}<path class="ar" d="M60 40 L95 70 M240 40 L205 70"/></g>`,

dir:`<g class="s">${BODY}${ARMS}${LEGS}<path class="dash" d="M150 10 V295"/></g>
<g class="s"><path class="ar a1" d="M250 120 V40 M244 50 L250 40 L256 50"/><path class="ar a1" d="M250 160 V250 M244 240 L250 250 L256 240"/>${L(250,32,'Superior','middle')}${L(250,266,'Inferior','middle')}</g>
<g class="s"><path class="ar a2" d="M70 245 H136 M126 239 L136 245 L126 251"/><path class="ar a2" d="M60 245 H10 M20 239 L10 245 L20 251"/>${L(75,236,'Medial')}${L(10,236,'Lateral')}</g>
<g class="s"><circle cx="112" cy="110" r="5" class="dot"/><circle cx="101" cy="185" r="5" class="dot d2"/>${L(118,100,'Proximal')}${L(92,182,'Distal','end')}</g>`,

planes:`<g class="s">${BODY}${ARMS}${LEGS}</g>
<g class="s"><rect x="146" y="5" width="8" height="290" class="pl p1"/>${L(158,20,'Sagittal')}</g>
<g class="s"><path class="pl p2" d="M70 30 L230 30 L250 60 L250 290 L90 290 L70 260 Z" opacity=".6"/>${L(235,80,'Coronal','end')}</g>
<g class="s"><path class="pl p3" d="M60 150 L240 150 L270 175 L90 175 Z"/>${L(272,170,'Transverse','end')}</g>`,

skeleton:`<g class="s ax"><path d="M130 30 Q130 8 150 8 Q170 8 170 30 Q170 45 162 50 L162 58 H138 L138 50 Q130 45 130 30Z"/><circle cx="142" cy="30" r="5"/><circle cx="158" cy="30" r="5"/>${L(178,25,'Skull')}</g>
<g class="s ax"><path d="M150 60 V200"/><path d="M146 68h8M146 78h8M146 88h8M146 98h8M146 108h8M146 118h8M146 128h8M146 138h8M146 148h8M146 158h8M146 168h8M146 178h8M146 188h8"/><path d="M150 90 V130"/><path d="M150 85 Q115 88 112 100 M150 85 Q185 88 188 100 M150 97 Q112 100 110 114 M150 97 Q188 100 190 114 M150 109 Q112 112 112 128 M150 109 Q188 112 188 128 M150 121 Q116 125 118 142 M150 121 Q184 125 182 142"/>${L(196,120,'Ribs')}${L(8,250,'Vertebral column')}</g>
<g class="s ap"><path d="M150 72 L110 76 M150 72 L190 76"/><path d="M110 78 L98 140 L92 195 M98 140 L100 195 M190 78 L202 140 L208 195 M202 140 L200 195"/><path d="M90 198 l-4 18 M96 199 l0 20 M102 198 l3 18 M210 198 l4 18 M204 199 l0 20 M198 198 l-3 18"/>${L(30,80,'Shoulder girdle')}${L(6,150,'Humerus')}</g>
<g class="s ap"><path d="M120 200 Q150 230 180 200 Q182 222 165 228 H135 Q118 222 120 200Z"/><path d="M135 228 L128 300 M165 228 L172 300"/><circle cx="129" cy="268" r="5"/><circle cx="171" cy="268" r="5"/>${L(186,215,'Pelvis')}${L(180,290,'Femur')}</g>`,

longbone:`<g class="s"><path class="b" d="M135 80 V220 M165 80 V220"/>${L(180,150,'Diaphysis')}</g>
<g class="s"><path class="b" d="M135 80 Q110 70 115 45 Q120 20 150 25 Q180 20 185 45 Q190 70 165 80"/><path class="b" d="M135 220 Q110 230 115 255 Q120 280 150 275 Q180 280 185 255 Q190 230 165 220"/>${L(195,45,'Epiphysis')}${L(195,260,'Epiphysis')}</g>
<g class="s"><path class="gp" d="M122 70 Q150 78 178 70 M122 230 Q150 222 178 230"/>${L(20,72,'Growth plate')}</g>
<g class="s"><rect x="142" y="90" width="16" height="120" rx="8" class="mar"/>${L(20,150,'Medullary cavity')}<path class="ar" d="M95 146 L140 150"/></g>`,

spine:`<g class="s"><path class="v c" d="M160 20 Q150 50 160 75"/>${[0,1,2,3,4,5,6].map(i=>`<rect x="${150+Math.sin(i/6*3)*-6}" y="${20+i*8}" width="18" height="6" rx="2" class="vb vc"/>`).join('')}${L(190,50,'Cervical (7)')}</g>
<g class="s">${[...Array(12)].map((_,i)=>`<rect x="${158+Math.sin(i/11*3.14)*14}" y="${78+i*9}" width="20" height="7" rx="2" class="vb vt"/>`).join('')}${L(200,130,'Thoracic (12)')}</g>
<g class="s">${[...Array(5)].map((_,i)=>`<rect x="${156-Math.sin(i/4*3.14)*10}" y="${188+i*12}" width="24" height="10" rx="3" class="vb vl"/>`).join('')}${L(196,215,'Lumbar (5)')}</g>
<g class="s"><path class="vb vs" d="M158 250 L184 252 L178 280 L166 284 Z"/><path class="vb vs" d="M168 286 L176 286 L170 298Z"/>${L(196,272,'Sacrum')}${L(196,295,'Coccyx')}</g>`,

mtypes:`<g class="s">${[0,1,2].map(i=>`<rect x="20" y="${30+i*22}" width="260" height="18" rx="9" class="m1"/>`).join('')}${[...Array(26)].map((_,i)=>`<path d="M${30+i*10} 30 v62" class="st"/>`).join('')}<circle cx="60" cy="39" r="3" class="dot"/><circle cx="160" cy="61" r="3" class="dot"/><circle cx="240" cy="83" r="3" class="dot"/>${L(20,22,'Skeletal')}</g>
<g class="s"><path class="m2" d="M20 140 H110 L130 125 H200 M110 140 L130 160 H280 M200 125 H280"/><path class="m2" d="M20 150 H105 M135 150 H280"/><path d="M160 122 v12 M220 150 v14" class="disc"/><circle cx="70" cy="145" r="3" class="dot"/><circle cx="240" cy="157" r="3" class="dot"/>${L(20,118,'Cardiac')}${L(280,180,'Intercalated disc','end')}</g>
<g class="s">${[0,1,2,3].map(i=>`<path class="m3" d="M${25+i*65} 240 Q${57+i*65} 220 ${90+i*65} 240 Q${57+i*65} 260 ${25+i*65} 240Z"/><circle cx="${57+i*65}" cy="240" r="3" class="dot"/>`).join('')}${L(20,212,'Smooth')}</g>`,

arm:`<g class="s"><path class="b" d="M70 60 L150 160"/><circle cx="66" cy="55" r="10" class="b"/>${L(30,40,'Humerus')}</g>
<g class="s"><path class="b" d="M152 160 L255 120 M150 168 L255 132"/>${L(220,105,'Radius/Ulna')}</g>
<g class="s"><path class="mus" d="M80 62 Q100 95 135 140 Q125 110 80 62Z" style="stroke-width:3"/><path class="mus" d="M80 62 C110 80 140 120 160 150 C150 130 120 90 80 62Z"/>${L(92,58,'Origin')}</g>
<g class="s"><path class="tend" d="M158 150 L175 152"/><circle cx="176" cy="152" r="4" class="dot"/>${L(178,172,'Insertion (radius)')}</g>
<g class="s"><path class="mus m4" d="M60 70 C70 110 110 160 140 172 C120 150 80 105 60 70Z"/>${L(40,150,'Triceps')}${L(150,100,'Biceps')}</g>`,

muscles:`<g class="s">${BODY}${ARMS}${LEGS}</g>
<g class="s"><path class="mus" d="M125 76 Q108 78 108 100 L118 96 Z M175 76 Q192 78 192 100 L182 96 Z"/>${L(40,85,'Deltoid')}</g>
<g class="s"><path class="mus" d="M110 102 Q104 122 106 140 L112 138 Q114 120 116 104Z M190 102 Q196 122 194 140 L188 138 Q186 120 184 104Z"/>${L(40,125,'Biceps')}</g>
<g class="s"><path class="dia" d="M124 125 Q150 100 176 125"/>${L(200,112,'Diaphragm')}</g>
<g class="s"><path class="mus" d="M128 172 Q122 200 128 225 L142 225 Q146 198 142 172Z M172 172 Q178 200 172 225 L158 225 Q154 198 158 172Z"/>${L(195,200,'Quadriceps')}</g>`,

heart:`<g class="s"><path class="ho" d="M150 285 C90 240 45 190 55 130 C62 90 100 75 130 90 L150 100 L170 90 C200 75 238 90 245 130 C255 190 210 240 150 285Z"/></g>
<g class="s"><path class="ra" d="M70 125 Q75 95 120 100 L140 140 L80 160Z"/><path class="rv" d="M80 165 L142 145 L150 270 C110 240 80 210 80 165Z"/>${L(60,120,'RA','end')}${L(95,215,'RV')}</g>
<g class="s"><path class="la" d="M160 100 Q215 92 230 125 L222 160 L160 140Z"/><path class="lv" d="M158 145 L222 165 C225 210 195 245 152 272Z" style="stroke-width:6"/>${L(240,120,'LA')}${L(185,215,'LV')}</g>
<g class="s"><path class="sep" d="M150 105 L152 272"/><path class="ves" d="M155 95 Q150 40 200 35 Q235 38 230 70 M215 50 V20"/><path class="vs2" d="M125 95 Q120 60 140 40 M100 100 V20"/>${L(205,15,'Aorta')}${L(60,15,'SVC')}${L(118,30,'Pulm. trunk')}</g>`,

flow:`${(()=>{const box=(x,y,w,t,c)=>`<rect x="${x}" y="${y}" width="${w}" height="36" rx="10" class="${c}"/>`+L(x+w/2,y+23,t,'middle');
return `<g class="s">${box(20,20,110,'Body (venae cavae)','bx')}${box(20,90,110,'Right atrium','ra')}<path class="ar" d="M75 56 V88"/></g>
<g class="s">${box(20,170,110,'Right ventricle','rv')}<path class="ar" d="M75 126 V168"/>${L(80,150,'tricuspid')}</g>
<g class="s">${box(105,250,90,'Lungs','bx lung')}<path class="ar ab" d="M75 206 Q75 268 103 268"/>${L(20,240,'pulmonary trunk')}</g>
<g class="s">${box(170,170,110,'Left atrium','la')}<path class="ar ar2" d="M197 268 Q225 268 225 208"/>${L(212,240,'pulm. veins')}</g>
<g class="s">${box(170,90,110,'Left ventricle','lv')}<path class="ar ar2" d="M225 168 V128"/>${L(230,150,'mitral')}</g>
<g class="s">${box(170,20,110,'Aorta → body','bx')}<path class="ar ar2" d="M225 88 V58"/>${L(230,78,'aortic valve')}</g>`})()}`,

conduction:`<g class="s"><path class="ho" d="M150 285 C90 240 45 190 55 130 C62 90 100 75 130 90 L150 100 L170 90 C200 75 238 90 245 130 C255 190 210 240 150 285Z"/><path class="dash" d="M150 105 L152 272"/><path class="cor" d="M130 92 Q95 110 90 170 M168 92 Q190 120 185 180 M172 96 Q215 105 230 150"/>${L(20,200,'Coronary a.')}</g>
<g class="s"><circle cx="105" cy="110" r="9" class="node"/>${L(70,96,'SA node')}</g>
<g class="s"><path class="imp" d="M110 116 Q130 140 145 150"/><circle cx="145" cy="152" r="8" class="node"/>${L(160,145,'AV node')}</g>
<g class="s"><path class="cd" d="M148 160 V200 M150 200 Q120 220 115 245 M152 200 Q182 220 188 245"/>${L(160,190,'Bundle of His')}</g>
<g class="s"><path class="pk" d="M115 245 Q100 230 90 200 M115 245 Q130 262 150 270 M188 245 Q205 230 212 200 M188 245 Q170 262 152 270 M100 220 l-12 4 M205 222 l12 4"/>${L(200,280,'Purkinje fibers')}</g>`,

airway:`<g class="s"><path class="aw" d="M60 60 Q60 30 95 30 L130 30 Q135 55 120 70 L95 72 Q70 72 60 60Z"/>${L(20,22,'Nasal cavity')}</g>
<g class="s"><path class="aw" d="M130 32 Q150 40 150 70 L150 120 M120 70 Q135 80 135 120"/>${L(160,80,'Pharynx')}</g>
<g class="s"><path class="aw lx" d="M132 120 L153 120 L156 150 L130 150Z"/><path class="ep" d="M128 112 Q120 104 132 100"/>${L(160,140,'Larynx')}${L(70,104,'Epiglottis')}</g>
<g class="s"><path class="aw" d="M133 150 V215 M153 150 V215"/>${[160,170,180,190,200,210].map(y=>`<path class="ring" d="M133 ${y} Q143 ${y+4} 153 ${y}"/>`).join('')}${L(162,185,'Trachea')}</g>
<g class="s"><path class="aw" d="M133 215 L95 260 M153 215 L200 255"/><path class="aw" d="M143 222 L108 270 M143 222 L188 265"/><circle cx="143" cy="220" r="3" class="dot"/>${L(150,240,'Carina')}${L(30,285,'R main bronchus')}${L(270,285,'L main','end')}</g>`,

lungs:`<g class="s"><path class="aw" d="M150 20 V90 M150 90 L120 115 M150 90 L182 112"/>${L(158,40,'Trachea')}</g>
<g class="s"><path class="lr" d="M118 70 Q60 75 45 190 Q45 270 130 265 Q138 180 130 110Z"/><path class="fis" d="M128 160 Q90 150 52 130 M129 200 Q90 210 50 220"/>${L(70,110,'Superior')}${L(70,180,'Middle')}${L(70,245,'Inferior')}</g>
<g class="s"><path class="ll" d="M184 70 Q240 75 255 190 Q255 270 172 265 Q168 230 190 215 Q170 200 175 160 Q168 120 184 110Z"/><path class="fis" d="M178 120 Q215 170 252 210"/>${L(198,120,'Superior')}${L(200,250,'Inferior')}${L(160,232,'Lingula','end')}</g>
<g class="s"><path class="pleu" d="M115 62 Q50 65 35 190 Q35 282 135 275 M188 62 Q252 65 265 190 Q265 282 166 275"/>${L(20,40,'Pleura')}</g>`,

nervous:`<g class="s"><path class="br" d="M110 40 Q110 10 150 10 Q190 10 190 40 Q190 62 160 66 H140 Q110 62 110 40Z"/>${L(200,35,'Brain')}</g>
<g class="s"><path class="sc" d="M150 66 V230"/>${L(158,150,'Spinal cord')}</g>
<g class="s"><path class="nv" d="M150 90 L100 120 L80 190 M150 90 L200 120 L220 190 M150 140 L115 150 M150 140 L185 150 M150 230 L125 290 M150 230 L175 290 M150 180 L110 200 M150 180 L190 200"/>${L(20,210,'Peripheral nerves')}</g>`,

neuron:`<g class="s"><circle cx="80" cy="150" r="24" class="soma"/><circle cx="80" cy="150" r="7" class="dot"/>${L(55,195,'Cell body')}</g>
<g class="s"><path class="nv" d="M60 136 L30 110 L20 90 M30 110 L10 115 M62 166 L35 195 L30 215 M35 195 L15 200 M80 126 L78 95 L65 80 M78 95 L92 78"/>${L(5,70,'Dendrites')}</g>
<g class="s"><path class="nv" d="M104 150 H240"/>${[120,152,184].map(x=>`<rect x="${x}" y="142" width="26" height="16" rx="8" class="mye"/>`).join('')}${L(130,130,'Axon + myelin')}</g>
<g class="s"><path class="nv" d="M240 150 L270 125 M240 150 L275 150 M240 150 L270 175"/><circle cx="271" cy="124" r="4" class="dot"/><circle cx="277" cy="150" r="4" class="dot"/><circle cx="271" cy="176" r="4" class="dot"/>${L(290,205,'Axon terminals','end')}</g>`,

brain:`<g class="s"><path class="br" d="M45 150 Q40 70 120 55 Q200 40 245 95 Q270 135 250 170 Q235 195 200 195 L90 195 Q50 190 45 150Z"/></g>
<g class="s"><path class="lo1" d="M45 150 Q40 70 120 55 L140 54 Q130 110 135 150 L90 160 Q60 165 45 150Z"/>${L(70,110,'Frontal')}</g>
<g class="s"><path class="lo2" d="M140 54 Q200 45 235 85 L200 140 L135 150 Q130 110 140 54Z"/>${L(165,100,'Parietal')}</g>
<g class="s"><path class="lo3" d="M60 165 L135 150 L200 145 L205 190 L90 195 Q65 190 60 165Z"/>${L(115,180,'Temporal')}</g>
<g class="s"><path class="lo4" d="M235 85 Q270 135 250 170 Q235 190 205 190 L200 140Z"/>${L(215,150,'Occipital')}</g>
<g class="s"><path class="cb" d="M200 195 Q240 200 245 225 Q230 250 195 240 Q180 220 200 195Z"/><path class="bs" d="M165 195 L170 270 L185 270 L185 200"/>${L(210,262,'Cerebellum')}${L(120,265,'Brainstem')}</g>
<g class="s"><path class="sul" d="M150 52 Q145 100 128 152"/>${L(95,40,'Central sulcus')}</g>`,

cn:`<g class="s"><path class="br" d="M70 60 Q150 20 230 60 Q250 140 200 170 L180 175 L180 280 H120 L120 175 L100 170 Q50 140 70 60Z"/>${L(150,290,'Brainstem','middle')}</g>
<g class="s"><path class="nv n1" d="M135 60 V30 M165 60 V30"/><path class="nv n2" d="M130 100 Q150 90 170 100 M130 100 L100 85 M170 100 L200 85"/>${L(150,22,'I','middle')}${L(90,80,'II','end')}</g>
<g class="s"><path class="nv n3" d="M140 150 L95 150 M160 150 L205 150 M135 165 L90 175 M165 165 L210 175 M140 180 L90 195 M160 180 L210 195 M143 195 L100 215 M157 195 L200 215"/>${L(85,154,'III','end')}${L(85,180,'IV','end')}${L(85,200,'V','end')}${L(95,222,'VI','end')}</g>
<g class="s"><path class="nv n4" d="M130 220 L85 238 M170 220 L215 238 M130 228 L90 252 M170 228 L210 252"/>${L(80,242,'VII','end')}${L(85,258,'VIII','end')}</g>
<g class="s"><path class="nv n5" d="M180 235 L230 230 M180 245 L235 250 M180 255 L235 268 M180 265 L230 285"/>${L(240,234,'IX')}${L(240,254,'X')}${L(240,272,'XI')}${L(235,295,'XII')}</g>`,

gi:`<g class="s"><path class="gi1" d="M150 10 Q140 10 140 20 M150 20 V95"/>${L(160,20,'Mouth')}${L(160,60,'Esophagus')}</g>
<g class="s"><path class="stm" d="M150 95 Q205 85 210 120 Q212 150 180 160 Q160 162 150 150 Q170 145 175 125 Q170 105 150 110Z"/>${L(220,120,'Stomach')}</g>
<g class="s"><path class="si" d="M150 150 Q120 160 125 175 Q170 175 175 190 Q170 205 125 200 Q115 215 130 222 Q175 220 172 235 Q160 245 135 240"/>${L(180,212,'Small intestine')}</g>
<g class="s"><path class="li" d="M135 240 Q90 250 90 230 L90 140 Q90 128 110 128 L200 128 Q220 128 220 145 L220 240 Q220 262 195 262"/><path class="app" d="M92 248 q-10 12 -4 20"/>${L(20,190,'Ascending')}${L(108,122,'Transverse','middle')}${L(226,200,'Descending')}${L(30,275,'Cecum + appendix')}</g>
<g class="s"><path class="li" d="M195 262 Q160 268 155 280 V295"/>${L(165,292,'Rectum / anus')}</g>`,

liver:`<g class="s"><path class="lvr" d="M30 80 Q80 40 190 55 Q250 60 260 85 Q200 110 140 140 Q60 150 30 80Z"/>${L(90,90,'Liver')}</g>
<g class="s"><path class="gb" d="M120 130 Q118 160 135 165 Q148 160 140 132Z"/><path class="duct" d="M138 135 Q150 150 158 185"/>${L(60,165,'Gallbladder')}${L(162,165,'Bile duct')}</g>
<g class="s"><path class="pan" d="M165 195 Q200 175 260 185 Q262 198 240 200 Q200 200 172 212Z"/>${L(205,225,'Pancreas')}</g>
<g class="s"><path class="duo" d="M160 165 Q130 175 130 200 Q130 240 165 240 Q190 238 195 215"/><circle cx="158" cy="210" r="5" class="dot"/>${L(40,232,'Duodenum')}${L(170,262,'Major duodenal papilla')}</g>`
};
})();
