// The scenic spine uses the same metre grid as the side roads.
export const leg=50400
// Character of a country: sea (coast on the left), flat (no tunnels or passes),
// hills (height of the ridges beside the road), warm (Mediterranean planting),
// leafy (broadleaf woods), dry (passes of bare rock), left (left-hand traffic).
export const countries=[
 {code:'CH',name:'Swiss Alps',rise:1,bend:1,sign:'#205c45',labels:'Brienzersee Giessbach Haslital Guttannen Handegg Grimselpass Totensee Gletsch Oberwald Goms'},
 {code:'AT',name:'Tyrol',rise:1.13,bend:1.07,sign:'#20558c',labels:'Achensee Karwendel Inntal Innsbruck Landeck Arlberg Silvretta Paznaun Bregenzerwald Feldkirch'},
 {code:'DE',flat:true,hills:8,motorway:true,name:'Bavaria and the Black Forest',rise:.39,bend:.66,sign:'#1c4785',labels:'Bodensee Schwarzwald Allgäu Füssen Höllental Feldberg Titisee Kinzigtal Ortenau Freiburg'},
 {code:'FR',flat:true,sea:true,warm:true,name:'Provence and the Riviera',rise:.58,bend:.89,sign:'#235b48',labels:'Cassis Estérel Valensole Grasse Verdon Turini Sainte-Croix Luberon Maures Menton'},
 {code:'IT',sea:true,warm:true,name:'Amalfi and the Dolomites',rise:.91,bend:1.15,sign:'#1c5f47',labels:'Amalfi Ravello Toscana Positano Gardesana Dolomiti Misurina Sella Cadore Bolzano'},
 {code:'NO',sea:true,name:'Norwegian fjords',rise:1.26,bend:1.05,sign:'#244d75',labels:'Geiranger Norddal Eidsdal Valldal Gudbrandsjuvet Trollstigen Djupvatnet Romsdal Rødven Åndalsnes'},
 {code:'GB',flat:true,hills:24,leafy:true,left:true,crops:[0xa9a13c,0x7f9448],name:'England · Lake District',rise:.44,bend:1.02,sign:'#1d5c3c',labels:'Windermere Grizedale Buttermere Ambleside Ullswater Kirkstone Wastwater Borrowdale Whinlatter Keswick'},
 {code:'BE',flat:true,hills:11,leafy:true,motorway:true,crops:[0xb7a24e,0x8f9a4a],name:'Belgium · Ardennes',rise:.33,bend:.8,sign:'#24559a',labels:'Robertville Ardennes Condroz Durbuy Semois Hautes-Fagnes Bütgenbach Famenne Saint-Hubert Bouillon'},
 {code:'NL',flat:true,hills:1.2,low:true,leafy:true,motorway:true,crops:[0xc9302c,0xe9c22f,0xd9698f,0x7c3f8f,0xe8792b,0xe9e1e4],name:'Netherlands · Tulips and windmills',rise:.035,bend:.38,sign:'#1f4f9c',labels:'IJsselmeer Veluwe Bollenstreek Giethoorn Kinderdijk Zaanstreek Markermeer Beemster Heuvelrug Volendam'},
 {code:'HU',flat:true,hills:6,low:true,leafy:true,crops:[0xe0b021,0xd3a11f,0x8a9446],name:'Hungary · Balaton and the Puszta',rise:.15,bend:.6,sign:'#1f5b8f',labels:'Balaton Bakony Hortobágy Tihany Dunakanyar Mátra Tisza Kiskunság Bükk Hollókő'},
 {code:'HR',sea:true,warm:true,dry:true,name:'Croatia · Dalmatia',rise:.74,bend:1.06,sign:'#1f4f93',labels:'Makarska Paklenica Konavle Cavtat Krka Velebit Plitvice Pelješac Biokovo Trogir'},
 {code:'BA',leafy:true,name:'Bosnia · Neretva and Bjelašnica',rise:.97,bend:1.13,sign:'#22558a',labels:'Jablanica Sutjeska Blagaj Počitelj Neretva Bjelašnica Prokoško Vrbas Kozara Jajce'},
 {code:'GR',sea:true,warm:true,dry:true,name:'Greece · Aegean and Pindus',rise:.82,bend:1.09,sign:'#1d5fa0',labels:'Monemvasia Taygetos Messinia Arachova Vikos Parnassos Metsovo Meteora Pelion Nafplio'},
 {code:'TR',sea:true,warm:true,dry:true,name:'Türkiye · Lycia and the Taurus',rise:.92,bend:1.11,sign:'#1f5d3f',labels:'Kaş Köyceğiz Selimiye Kalkan Göksu Gülek Sertavul Kapadokya Kazdağı Şirince'}
]
// Six countries make one continuous drive of 302 km. Longer roads would lose
// coordinate precision far from the origin, so the others form drives of their own.
export const tours=['CH AT DE FR IT NO','GB BE NL HU HR BA','GR TR BA HR HU AT'].map(t=>t.split(' ').map(code=>countries.findIndex(c=>c.code===code)))
for(const c of countries)c.labels=c.labels.split(' ')
export function skyFor(s){
 if(!s)return null
 const {code,id,pass,forest}=s
 if(code==='CH')return pass||id===4||id===7?'pass':'lake'
 if(code==='IT'&&[5,6,7,8].includes(id))return 'pass'
 if(code==='AT'&&pass)return 'alps4'
 if(code==='DE'&&forest&&s.k>2)return 'kloppenheim_06'
 if(code==='NO'&&pass)return 'snow_field'
 if(code==='FR'&&(id===5||id===7))return 'at'
 const other={GB:pass||id===5?'alps_field':'kloppenheim_06',BE:forest?'de':'kloppenheim_06',NL:'kloppenheim_06',HU:id===0||id===6?'de':'kloppenheim_06',HR:s.coast?'coastal_rocks':pass?'it':'fr',BA:pass?'pass':'at',GR:s.coast?'coastal_rocks':'fr',TR:pass?'it':s.coast?'coastal_rocks':'fr'}[code]
 return other||code.toLowerCase()
}
