// What people talk about. name | how readily the word gets replaced (1 = average) | meanings it can drift from | what it can be built out of
export const CONCEPTS = `
head|1.1|top stone|
eye|.3|see|
ear|.5|hear leaf|
nose|.6|beak|
mouth|1|door face|
face|1.4|eye mouth|eye+mouth
tooth|.3|bone|
tongue|.3|leaf|
hand|.4|five|
foot|.6|root|
knee|.6|bend|foot+head
heart|.4|breath seed|
blood|.6|red|red+water
bone|.6|horn stone|
skin|1.2|bark|
hair|1.1|grass feather|head+grass
breath|1.2|wind|
milk|.7|white|white+water
tear|.6|salt drop|eye+water
drop|1.2|tear rain|small+water
mother|.6||
father|.6||
child|1.4|small|small+person
person|1|child earth|
name|.3|word|
word|1.2|name mouth|
friend|1.6|hand|bread+person
stranger|1.7|enemy sea|new+person
enemy|1.7|stranger|bad+person
ghost|1.7|breath shadow|dead+person
sun|.5|day fire|day+eye
moon|.6|night|night+sun
star|.4|seed eye|night+eye
sky|1.2|cloud top|
day|.7|sun|
night|.4|black sleep|
shadow|1.1|night black|
year|1|winter|
winter|.9|cold snow|cold+year
rain|.9|water|sky+water
snow|.7|white|white+rain
cloud|1.1|sky smoke|sky+smoke
wind|.7|breath|
thunder|1|drum|sky+drum
fire|.7|burn|
smoke|.7|breath|fire+breath
ash|.7|grey|fire+sand
water|.5|river|
river|1|water path|long+water
sea|1.1|water salt|big+water
wave|1.4|hill water|sea+hill
sand|1|earth|small+stone
salt|.4|sea white|sea+stone
stone|.7|hill|
earth|.8|sand|
hill|1.2|head stone|big+stone
path|1.4|foot|foot+earth
forest|1.3|tree hill|big+tree
tree|.8|wood|
wood|1|tree|
leaf|.8|ear tongue|
root|.8|foot|tree+foot
bark|1.2|skin|tree+skin
seed|.9|egg|
grass|1.1|hair green|
flower|1.2|leaf|
berry|1.2|seed eye|red+seed
fish|.5||
bird|.8|feather|
egg|.6|bird seed|bird+stone
feather|.8|leaf hair|bird+hair
wing|1.1|feather hand|bird+hand
beak|1.2|nose horn|bird+nose
horn|.5|bone|head+bone
tail|1.2|root rope|
dog|.7||
wolf|.9|dog|forest+dog
bear|1.2|brown honey|honey+wolf
snake|1.1|rope|long+fish
louse|.4|seed|
bee|.9|honey|honey+bird
honey|.6|bee sweet|bee+water
goat|1|horn|
sheep|.9|goat|
house|1|fire|
door|.9|mouth|house+mouth
bread|1.2|seed|
boat|1.1|wood|sea+house
net|1.1|rope|fish+rope
rope|1.3|hair|
knife|1.4|tooth stone|hand+tooth
drum|1.4|skin|
top|1.3|head|
eat|.6|tooth|
drink|.6|water|
sleep|.7|night|
dream|1|sleep see|night+see
die|.6|sleep go|
dead|1.1|die cold|
see|1|eye know|
hear|.7|ear|
know|.8|see|
say|1|word|
sing|1|say bird|
give|.7|hand|
come|.6|go|
go|1.2|foot path|
sit|.7||
stand|.7|tree|
bend|1.3|knee|
burn|1|fire|
fly|1|feather|
swim|1|fish|
red|.7|blood|
black|1|night ash|
white|1|snow milk|
green|.8|grass leaf|
grey|1.2|ash wolf|
brown|1.2|earth bear|
new|.4|young|
young|1|new small|
old|1|dead grey|
small|1.3|child|
big|1.3|old|
long|.6||
good|1.3|sweet|
bad|1.4|bend|
cold|1|winter snow|
warm|.9|sun fire|
sweet|.7|honey|
dry|.8|sand|
full|.6||
one|.4||
two|.2||
three|.2||
four|.3||
five|.3|hand|
I|.2||
you|.3||
we|.4||
who|.3||
not|.4||
`.trim().split('\n').map(l => {
  const [name, rate, shifts, built] = l.split('|');
  return { name, rate: +rate, shifts: shifts ? shifts.split(' ') : [], built: built ? [built.split('+')] : [] };
});
export const INDEX = Object.fromEntries(CONCEPTS.map((c, i) => [c.name, i]));
for (const c of CONCEPTS) {
  // drifts from meanings that are not in the list carry no word, so drop them
  c.shifts = c.shifts.filter(s => s in INDEX).map(s => INDEX[s]);
  c.built = c.built.map(b => b.map(p => { if (!(p in INDEX)) throw new Error(`${c.name}: ${p}?`); return INDEX[p]; }));
}
export const N = CONCEPTS.length;

// The rhyme every child on the island learns. It obeys sound laws but nobody ever replaces a word in it.
export const RHYME = ['one', 'two', 'three', 'four', 'moon', 'child', 'sleep', 'water'].map(w => INDEX[w]);

// What a place is called after: [describing words, things], by what the land is like there
export const PLACE = {
  coast: ['sea', 'sand', 'salt', 'wave', 'boat', 'net', 'fish'],
  river: ['river', 'water', 'fish', 'path'],
  high: ['stone', 'hill', 'snow', 'cloud', 'goat', 'wind', 'top'],
  low: ['tree', 'forest', 'grass', 'berry', 'bee', 'wolf', 'bear', 'root'],
  any: ['black', 'white', 'red', 'green', 'grey', 'new', 'old', 'big', 'small', 'long', 'cold', 'dry', 'two', 'three', 'sun', 'star', 'dog', 'bird', 'mother', 'ghost', 'good', 'bad'],
};
