/* The homepage quiz script: five short conversations, one per situation pill.
   Source: the Claude Doc "Homepage quiz: the script" (Paddy's wording). Edit the words here.
   Per pill: open (opening line), qs (three core questions, each option has a reaction line),
   ends (written endings, first match wins; each has a beat line and its key phrase), sq (sharper-read questions), sh (sharper headlines and quoted takes,
   first match wins). `a` is the three core answers as keys, `s` is the sharper answers by id.
   Guide keys: stages, cow, tax, principles, market, first10k. lead: 'wa' (WhatsApp leads) or 'book' (the call leads). */
window.TEIQ=(function(){
var EF='Is any of your money set aside for emergencies?';
var HELP={id:'help',q:'What would help most?',o:[['Understanding how it all works','understand'],['A plan I can follow','plan'],['Someone to keep me on track','keep'],['Being told what to buy','buy']]};
var EFLONG={id:'ef',q:'How long would your emergency fund last if you were unable to work?',o:[['Less than a Month','lt1'],['1-2 Months','m12'],['3-6 Months','m36'],['About a Year','y1'],['Over a Year','y1p']]};
var FALL=function(extra){return {id:'fall',q:'If your investments fell 20% in a year, what would you do?',o:[['Sell','sell'],['Feel uneasy, but hold','uneasy'],['Hold calmly','calm']].concat(extra||[]).concat([['No idea','none']])};};
var HOR3={id:'horizon',q:'How long could your money stay invested?',o:[['Under 5 years','u5'],['5-15 years','m15'],['More than 15 years','l15']]};
function is(i,v){return function(a){return a[i]===v;};}
function any(){var f=arguments;return function(a,s){for(var i=0;i<f.length;i++)if(f[i](a,s))return true;return false;};}
function all(){var f=arguments;return function(a,s){for(var i=0;i<f.length;i++)if(!f[i](a,s))return false;return true;};}
function sv(id,v){return function(a,s){return s[id]===v;};}
var yes=function(){return true;};

return {
/* ---------------- Pill 1: savings just sitting there ---------------- */
idle:{
  label:'My savings are just sitting there',
  open:'Idle savings lose ground to inflation. Three taps to find your next step.',
  qs:[
    {id:'buffer',q:'Is any of your savings set aside for emergencies?',o:[
      ['Yes, three months or more','y','Ok Great place to start. That part is covered, we can put the rest of it to work now!'],
      ['Some of it','some','Nice start. We will come back to that.'],
      ['No, it is all just savings','n',"Ok well some of it already has a job (Emergency Fund), we'll figure out what to do with the rest together!"]]},
    {id:'sat',q:'How long have your savings been sitting there?',o:[
      ['Under a year','u1','Early days. Nothing lost yet.'],
      ['One to three years','y13','This is where inflation starts to take control.'],
      ['Longer than I would like to admit','long','Ok, well unfortunately inflation has been quietly working against it.']]},
    {id:'for',q:'What are your savings for?',o:[
      ['A goal with a date','goal','OK, this affects how much risk you can take with the rest of your money.'],
      ['A rainy day','rainy','That is your buffer. Good.'],
      ['No particular reason','none','Great, this is the easiest place to start. Ready to put this money to work?']]}],
  ends:[
    {id:'nobuffer',beat:"Ok, so some of this is already working as your emergency fund. The rest needs a job to do. Cash beyond 3-6 months of spending can be quietly eroded by inflation.",key:"needs a job to do",when:is(0,'n'),stg:'1, The Foundations',h:'Part of it is your safety net. The rest needs to be put to work.',p:'3-6 months of spending is the usual measure for an emergency fund. Anything beyond it is idle cash which may be losing buying power to inflation.',g:'cow',lead:'wa',b:"Get in touch if you're struggling to figure out where that line is for you!"},
    {id:'somebuffer',beat:"Good news, you're already part of the way there. Once 3-6 months of spending is covered, everything else gets simpler.",key:"3-6 months of spending",when:is(0,'some'),stg:'1, The Foundations',h:"Let's finish the buffer first. Then the rest can be put to work.",p:'Until a buffer of about 3-6 months is in place, savings are doing their job. Everything else waits for that.',g:'stages',lead:'wa',b:'Want to know how much is enough? Ask us.'},
    {id:'goal',beat:"A date on your money changes everything. The timeline decides how much risk you can take.",key:"how much risk you can take",when:is(2,'goal'),stg:'2, Building the Base',h:'Cash with a deadline needs a real plan to match.',p:'A clear deadline decides how much risk you can tolerate, which impacts how you can put your money to work.',g:'tax',lead:'book',b:"Not sure on your appetite for risk? Don't worry, we can help you figure it out!"},
    {id:'rainy',beat:"That's a safety net doing its job. The question now is how much of it needs to be there.",key:"doing its job",when:is(2,'rainy'),stg:'2, Building the Base',h:'A buffer is cash with a purpose. Anything beyond it is idle in need of a role.',p:"If all of it is rainy-day money, the question is how much of it needs to be. Past that line, savings could be put to more effective use.",g:'cow',lead:'wa',b:"Get in touch if you're struggling to figure out what 'Enough' actually means!"},
    {id:'none',beat:"Money with no job is the easiest place to start. Time in the market is where it all begins.",key:"Time in the market",when:yes,stg:'2, Building the Base',h:'Savings with no job are the easiest place to start.',p:'Cash with no purpose is a plan waiting to be written. Time in the market is the first idea to understand.',g:'market',lead:'book',b:'Ready to make money work for you?'}],
  extra:function(a){return a[1]==='long'?'It has been waiting a while, and so has inflation.':'';},
  sq:[
    {id:'stay',q:'How long could your savings stay untouched?',o:[['Under a year','u1'],['One to five years','m5'],['Five years or more','l5']]},
    EFLONG,
    {id:'held',q:'Where are your savings held?',o:[['Cash ISA','cisa'],['Ordinary savings account','sav'],['Current account','cur'],['A mix','mix'],['Not sure','x']]},
    {id:'worry',q:'What worries you most about investing your savings?',o:[['Losing money','lose'],['Picking the wrong thing','wrong'],['Not understanding it','understand'],['Tying it up','tie'],['Nothing, I have just not started','none']]},
    {id:'pension',q:'Do you have a workplace pension?',o:[['Yes','y'],['No','n'],['Not sure','x']]},
    HELP],
  sh:[
    {when:all(sv('worry','lose'),sv('stay','l5')),h:'Time is your friend and will calm your nerves',t:'Over five years or more, a fall has more time to recover. The risk is real, and it shrinks the longer the money can stay invested.'},
    {when:all(sv('worry','lose'),any(sv('stay','u1'),sv('stay','m5'))),h:'Money with a hard deadline should be kept safe',t:'Money needed within a few years cannot wait out a fall. It belongs somewhere safe, and the rest is a different question.'},
    {when:sv('worry','wrong'),h:'Education, Experience & Trust is the antidote',t:'Once you have learnt the basics and have gained some experience of markets these fears will alleviate.'},
    {when:sv('worry','understand'),h:'Understanding comes first, and it is quicker than it looks.',t:'Most of investing is four ideas: risk, time, cost and tax. Learn those and the rest is detail.'},
    {when:sv('worry','tie'),h:'How long it can stay decides what it can do.',t:'Access and growth pull against each other. The plan is choosing how much of each, and for how long.'},
    {when:sv('worry','none'),h:'No worries is a good place to be. Now the order matters.',t:'With no fear in the way, the question is structure: which account first, and why.'}]
},

/* ---------------- Pill 2: no plan ---------------- */
plan:{
  label:'I do not have a plan',
  open:"Having no plan is where most people start, and it's easier to fix than you'd think. Three quick taps!",
  qs:[
    {id:'buffer',q:EF,o:[
      ['Yes, 3-6 months or more','y',"Great, that's the foundation. Everything else gets built on top of it!"],
      ['Some','some',"Nice start. It comes first in any plan, so we'll make sure it's solid."],
      ['Not yet','n',"Ok, then that's where your plan begins. It's easier than it sounds!"]]},
    {id:'stop',q:'What has stopped you making a plan?',o:[
      ['I do not know where to start','start','Ok, then "start" is exactly the right word. We\'ll find it together!'],
      ['I tried and it did not stick','tried',"That's really common. Plans fail when they're not tied to real numbers."],
      ['Too many moving parts','parts',"That's exactly what a plan is for: one place for all of it!"],
      ['I have never had the time','time','A plan saves you time. The setup is the only cost.']]},
    {id:'does',q:'What does your plan need to do?',o:[
      ['Get me to a goal with a date','goal','Great, a date gives your plan its shape!'],
      ['Make my money last','last',"Ok, that's a different plan from growing your money. Both are well worth doing."],
      ['Just get me organised','org',"Organised is a real goal, and it's where most plans start!"]]}],
  ends:[
    {id:'nofund',beat:"This is the first hurdle. A plan with no emergency fund breaks at the first unexpected bill.",key:"the first hurdle",when:is(0,'n'),stg:'1, The Foundations',h:'Before the plan, you need a safety net.',p:'A plan with no emergency fund breaks at the first unexpected bill. Build 3-6 months of spending first and everything else has something solid to stand on.',g:'stages',lead:'wa',b:"Get in touch if you're not sure what an emergency fund looks like for you!"},
    {id:'somefund',beat:"You're closer than you think. A solid emergency fund is what every plan relies on.",key:"what every plan relies on",when:is(0,'some'),stg:'1, The Foundations',h:"Let's finish your emergency fund, then write the plan.",p:'A half-built emergency fund is a plan with a hole in it. Close that first, and everything after it gets easier.',g:'stages',lead:'wa',b:"Get in touch if you're struggling to work out how much is enough!"},
    {id:'goal',beat:"A goal with a date is the best starting point a plan can have. The timeline decides how much risk you can take.",key:"how much risk you can take",when:is(2,'goal'),stg:'4, Investment Philosophy',h:'You have a goal. Now it needs a real route.',p:'A route is a written plan: how much goes where, by when, and what could change it. A clear date also decides how much risk you can take.',g:'principles',lead:'book',b:'Ready to put your money to work towards that date?'},
    {id:'last',beat:"Making your money last is the first part of the plan. Once you're retired, the accounts it sits in decide whether you can take it on your terms, and how much tax comes with it. All of this affects how long your pot lasts.",key:"how long your pot lasts",when:is(2,'last'),stg:'4, Investment Philosophy',h:'Making your money last is a plan of its own.',p:'Drawing money down has its own rules: the order, the tax and the pace. Get those right and your money can keep working for you.',g:'tax',lead:'book',b:"Not sure where to start? Don't worry, we can map it out together!"},
    {id:'org',beat:"You've done the hard bit already: you have the pieces. A plan is what joins them up.",key:"joins them up",when:yes,stg:'4, Investment Philosophy',h:'You have the pieces. You need a plan to join them up.',p:'One written plan, with every step reasoned and checked with you, does far more than the pieces do alone.',g:'principles',lead:'book',b:'Ready to make your money work as one plan?'}],
  extra:function(a){return a[1]==='tried'?"Plans stick when they're built on real numbers and checked regularly.":'';},
  sq:[
    {id:'have',q:'Which of these do you already have?',hint:'Select all that apply.',multi:true,o:[['A workplace pension','pension'],['An ISA or Lifetime ISA','isa'],['Savings','savings'],['Investments','inv'],['Not much yet','little']]},
    {id:'purpose',q:'What is the money for?',o:[['A home','home'],['Retirement','ret'],['Freedom to choose','free'],['A bit of everything','all'],['Not sure yet','x']]},
    {id:'horizon',q:'How long do you have to get there?',o:[['Under 5 years','u5'],['5-15 years','m15'],['More than 15 years','l15'],['No deadline','none']]},
    {id:'owe',q:'Do you owe anything, apart from a mortgage or a student loan?',o:[['None','none'],['A little, and it is under control','little'],['Some, and it is a worry','worry']]},
    HELP],
  sh:[
    {when:sv('owe','worry'),h:"Debt changes the order, and that's ok.",t:'Interest on debt works like growth in reverse, so dealing with it belongs in any plan.'},
    {when:all(sv('purpose','home'),sv('horizon','u5')),h:'A home inside 5 years sets the plan.',t:"Money you need within 5 years can't wait out a fall, so where it sits matters as much as what it earns."},
    {when:sv('horizon','l15'),h:'Time is on your side.',t:'Over 15 years or more, time does the heavy lifting: steady amounts and low charges matter more than timing.'},
    {when:any(sv('purpose','free'),sv('purpose','all')),h:'A good plan starts with one picture of everything.',t:'Several goals compete for the same money. Writing down an order of priority stops them cancelling each other out.'},
    {when:function(a,s){return (s.have||'').split(',').indexOf('little')>-1;},h:'Small is fine. A plan makes it count!',t:'Starting small is completely normal: emergency fund first, then a regular amount, then the account it goes into.'}]
},

/* ---------------- Pill 3: new to investing ---------------- */
'new':{
  label:'I am new to investing',
  open:"Everyone starts somewhere, and you're in the right place. Three quick taps, then a straight answer!",
  qs:[
    {id:'buffer',q:EF,o:[
      ['Yes, 3-6 months or more','y','Great, investing starts from here!'],
      ['Some','some',"Nice start. We'll come back to it."],
      ['Not yet','n',"Ok, then that comes before investing. It's not a detour, it's step one."]]},
    {id:'have',q:'Which of these do you already have?',o:[
      ['A workplace pension','pension','Ok great, you may already be investing. Most workplace pensions are!'],
      ['An ISA or Lifetime ISA','isa',"Nice, that's a tax-free wrapper working for you."],
      ['Both','both',"Great, you're already using two different tax wrappers!"],
      ['Nothing yet','nothing','Ok, a clean start. That makes it easy to get the order right.']]},
    {id:'back',q:'What holds you back from investing?',o:[
      ['Not sure how it works','how',"That's the right thing to fix first, and it takes less time than people expect."],
      ['Scared of losing money','scared',"That's completely reasonable, and it's also the best place to start learning."],
      ['I do not know where to start','where','Then the order is your answer: emergency fund, wrapper, then investment.'],
      ['I do not have enough','enough',"Smaller than you think. Starting small is how most people start!"]]}],
  ends:[
    {id:'nofund',beat:"Starting with a safety net isn't a detour, it's the foundation that allows you to build. Without it everything crumbles to dust. Don't run before you can walk.",key:"the foundation",when:is(0,'n'),stg:'1, The Foundations',h:"Safety net first. Investing will be right here when you're ready.",p:'An emergency fund stops one bad month from forcing you to sell. It takes a few months to build and makes everything after it easier.',g:'first10k',lead:'wa',b:"Get in touch if you're struggling to work out what's realistic for you!"},
    {id:'pension',beat:"You may already be an investor. Most workplace pensions are invested for you.",key:"You may already be an investor",when:any(is(1,'pension'),is(1,'both')),stg:'3, Growing with Confidence',h:'You may already be investing. Most workplace pensions are!',p:"A workplace pension is invested in funds, usually with your employer adding on top. It's the first place to understand, because it's already working for you.",g:'market',lead:'book',b:"Want to know what yours is actually doing? Let's take a look together!"},
    {id:'isa',beat:"Great news! You already have one of the most advantageous wrappers working for you, now let's think about what goes inside it.",key:"what goes inside it",when:is(1,'isa'),stg:'3, Growing with Confidence',h:'You have a wrapper. What goes inside is the next question.',p:"A tax wrapper holds an investment but doesn't choose it. That choice depends on how long the money can stay and what it's for.",g:'tax',lead:'book',b:"Not sure what goes in yours? Don't worry, we can help you figure it out!"},
    {id:'scared',beat:"Being cautious is a good sign: it means you take your money seriously. Learn how it works and that caution becomes your strength, until you're making your own decisions with confidence.",key:"making your own decisions with confidence",when:is(2,'scared'),stg:'2, Building the Base',h:'Fear of losing is reasonable. Understanding it is what calms it.',p:'Falls are part of how markets work, and time is what absorbs them. Once you understand that, most of the fear goes.',g:'market',lead:'wa',b:"Not ready to commit? Get in touch and we'll talk it through, no pressure!"},
    {id:'order',beat:"Great news, you're starting with a clean slate. Get the order right: safety net in place, the right accounts, and then you can invest freely, knowing it can all fall into place and get easier.",key:"fall into place and get easier",when:yes,stg:'2, Building the Base',h:'Good start. The order is the whole plan.',p:'Emergency fund, then a tax wrapper, then the investment inside it. Most people start in the wrong order, which is why this matters.',g:'tax',lead:'book',b:'Ready to put your money to work, in the right order?'}],
  sq:[
    {id:'hope',q:'What do you hope your investing does?',o:[['Grow over time','grow'],['Give me an income later','income'],['Reach a specific goal','goal'],['Not sure','x']]},
    HOR3,
    {id:'worry',q:'What worries you most about investing?',o:[['Losing money','lose'],['Picking the wrong thing','wrong'],['Not understanding it','understand'],['Fees','fees'],['Not having enough time','time']]},
    FALL(),
    HELP],
  sh:[
    {when:sv('fall','sell'),h:'How you feel about a fall matters more than the fall itself.',t:'Selling in a fall turns a paper loss into a real one. A good plan decides in advance what a fall means for you.'},
    {when:sv('fall','none'),h:'Not knowing is the most useful answer.',t:"Nobody knows how they'll react until it happens. A plan is built so you don't have to find out in the moment."},
    {when:sv('worry','fees'),h:'Fees compound too, in the wrong direction.',t:"A small difference in yearly charges adds up over decades, which is why it's worth understanding before you choose anything."},
    {when:sv('worry','understand'),h:"Understanding comes first, and it's quicker than it looks!",t:'Most of investing comes down to four ideas: risk, time, cost and tax. Learn those and the rest is detail.'},
    {when:yes,h:'Time is your friend.',t:'Starting early matters more than starting big. Time does most of the work.'}]
},

/* ---------------- Pill 4: lost track of old pensions and accounts ---------------- */
lost:{
  label:'I have lost track of old pensions and accounts',
  open:"Lost pensions are more common than you'd think, and they can be found. Three quick taps!",
  qs:[
    {id:'count',q:'How many old pensions or accounts could there be?',o:[
      ['One or two','one',"Great, that's manageable. An afternoon, not a project."],
      ['Three to five','few',"That's really typical after a few jobs."],
      ['More than I can count','many',"Ok, then it's worth doing properly, once."],
      ['I am not sure there are any','none',"Worth checking! Many people find one they'd forgotten."]]},
    {id:'from',q:'Which are you trying to track down?',o:[
      ['Old workplace pensions','emp','Old workplace pensions are the ones most often lost.'],
      ['Old ISAs or savings accounts','isa',"Nice, those are usually easier to find than pensions."],
      ['Both','both','Both can be found, by different routes.'],
      ['Not sure','x',"Ok, then the start is a list of every job and bank you've had."]]},
    {id:'who',q:'Do you know who holds these accounts?',o:[
      ['Yes, all of them','all',"Great, that's the hard part done!"],
      ['Some of them','some','Ok, then we start with the ones you know.'],
      ['I have no idea','none',"Don't worry, there's a free service for exactly this."]]}],
  ends:[
    {id:'notsure',beat:"Good news, lost doesn't mean gone. Forgotten pots are one of the most common things we hear. Your old jobs are the map, and we can help you follow it.",key:"lost doesn't mean gone",when:is(0,'none'),stg:'2, Building the Base',h:"Worth checking. Many people find one they'd forgotten!",p:'A list of every job since you started work is the quickest test. It often turns up a pot.',g:'tax',lead:'wa',b:"Get in touch if you'd like a hand making the list!"},
    {id:'noidea',beat:"Not knowing where they are is where most people start, and it doesn't have to stay that way. Every old employer is a clue, and each clue gets you closer to being back in control.",key:"back in control",when:is(2,'none'),stg:'2, Building the Base',h:"Start by finding them. It's easier than it sounds!",p:"A free government service can trace an old workplace pension from an employer's name. Start with a list of every job you've had.",g:'tax',lead:'wa',b:"Get in touch if you're struggling to put the list together!"},
    {id:'many',beat:"That's a lot of accounts, and you're far from alone. Each one has its own charges, log ins and features, so seeing them all in one place is where control comes back.",key:"control comes back",when:any(is(0,'few'),is(0,'many')),stg:'3, Growing with Confidence',h:'Every pot is another set of charges. Fewer is easier.',p:'Several small pots mean several sets of charges and no single view. Pulling them together is a decision with trade-offs, not an automatic win.',g:'principles',lead:'book',b:"Not sure whether combining them makes sense? Don't worry, we can help you figure it out!"},
    {id:'some',beat:"Good news, you know where some of them are, so you're not starting from scratch. Begin with those, and the rest are often quicker to find than you'd think.",key:"not starting from scratch",when:is(2,'some'),stg:'2, Building the Base',h:"Let's find the rest, then see the whole picture.",p:'A partial list gives you a partial picture. Finding the missing ones is usually quicker than people expect.',g:'tax',lead:'wa',b:"Get in touch if you're not sure where to look next!"},
    {id:'known',beat:"Knowing where they are is the hard part, and you've done it. Now it's about seeing them as one picture, so you can decide what to do with them on your terms.",key:"one picture",when:yes,stg:'3, Growing with Confidence',h:'You know where they are. Now they need a plan.',p:'Knowing where they are is the hard part. Next comes seeing them as one picture and deciding what each is for, so your money can work harder.',g:'principles',lead:'book',b:'Ready to see it all as one picture?'}],
  sq:[
    EFLONG,
    {id:'age',q:'Roughly how old is the oldest pension or account?',o:[['Under 5 years','u5'],['5-15 years','m15'],['More than 15 years','l15'],['Not sure','x']]},
    {id:'still',q:'Do you still pay into a workplace pension?',o:[['Yes','y'],['No','n'],['Not sure','x']]},
    {id:'want',q:'What would you want from bringing them together?',o:[['Simplicity','simple'],['Lower charges','charges'],['A clear total','total'],['Not sure','x']]},
    HELP],
  sh:[
    {when:any(sv('ef','lt1'),sv('ef','m12')),h:'Find the pensions, but build your emergency fund first.',t:'Pensions are locked away for decades. An emergency fund has to be reachable, so the two do very different jobs.'},
    {when:sv('want','simple'),h:'One picture beats five statements.',t:'Several pots mean several logins, letters and charges. A single view is half the benefit before you have made a single decision.'},
    {when:sv('want','charges'),h:'Charges compound too, in the wrong direction.',t:"A small difference in yearly charges adds up over decades, which is why it's worth comparing before you move anything."},
    {when:sv('want','total'),h:"You can't plan what you can't see.",t:'Until your pots add up to one number, every decision about them is a guess.'},
    {when:sv('want','x'),h:'Start with a list. Everything else follows!',t:'Every job, every bank, every old ISA. The list is the whole first step.'}]
},

/* ---------------- Pill 5: invest, but not to a plan ---------------- */
noplan:{
  label:'I invest, but not to a plan',
  open:"You're investing, so you already have a strategy. Three quick taps to bring it out!",
  qs:[
    {id:'buffer',q:'Before the investing: is any money set aside for emergencies?',o:[
      ['Yes, 3-6 months or more','y',"Great, that's the foundation under everything else!"],
      ['Some','some','Ok, then that goes first. Investing sits on top of it.'],
      ['Not yet','n',"Worth knowing. It changes the order, and it's very fixable."]]},
    {id:'doing',q:'How would you describe what you are doing?',o:[
      ['Regular amounts into funds','reg','Nice, automatic and regular is a strong habit!'],
      ['Picking individual shares','shares',"Ok, that's a strategy with a lot of moving parts."],
      ['Following a named approach (index, dividends, growth)','named',"Great, a named approach. Next question is whether it's yours."],
      ['Honestly, a bit of everything','mix',"That's how portfolios drift, and it's really common."]]},
    {id:'from',q:'Where did your investing approach come from?',o:[
      ['A creator or social media','creator',"Plenty of people start there. Just remember those strategies were built for someone else."],
      ['A friend or family member','friend','Trusted, but built around their situation, not yours.'],
      ['A book or a course','book','A solid start. Now it needs to fit your situation.'],
      ['A platform or an app','app','Convenient, but built to be easy, not necessarily to fit you.'],
      ['A professional','pro',"Great, then a plan may already exist. We'd love to see it."],
      ['I worked it out myself','self',"Ok, so you've done the work. The gap is the plan around it!"]]}],
  ends:[
    {id:'nofund',beat:"Here's the thing to know before anything else. Without an emergency fund, one bad month can force you to sell at the wrong moment, and a safety net is what protects you from that.",key:"force you to sell at the wrong moment",when:is(0,'n'),stg:'1, The Foundations',h:'Foundations first. Then back to your strategy.',p:'Investing without an emergency fund means one bad month can force a sale at the wrong moment. Build 3-6 months of spending first and your strategy stands on firmer ground.',g:'stages',lead:'wa',b:"Get in touch if you're not sure what that means for your investments!"},
    {id:'creator',beat:"Learning from creators is a great place to start, and plenty of people do. The next step is making sure what you've learnt fits your life, not theirs.",key:"fits your life, not theirs",when:is(2,'creator'),stg:'4, Investment Philosophy',h:"Someone else's strategy was built for someone else.",p:'A strategy fits a situation: your income, goals, timeline and temperament. A borrowed one was built for the person who made it.',g:'principles',lead:'book',b:'Want to test whether it really fits you? We can help you figure it out!'},
    {id:'shares',beat:"Picking your own shares takes real interest and effort. Well done! With purpose, how much sits in any one company becomes a decision, so one bad pick matters less.",key:"so one bad pick matters less",when:is(1,'shares'),stg:'4, Investment Philosophy',h:'Picking shares is a strategy with no safety net of its own.',p:'A handful of shares can move together. How much sits in any one company, and why, is the part a plan decides.',g:'tax',lead:'book',b:"Want a second pair of eyes on it? Let's take a look together!"},
    {id:'reg',beat:"Putting money in regularly and automatically is a habit worth being proud of. Your money is already working, and a plan gives it a destination, so every month is heading somewhere on purpose.",key:"heading somewhere on purpose",when:is(1,'reg'),stg:'4, Investment Philosophy',h:'Regular and automatic is a strong habit. A plan gives it a destination.',p:"Putting in the same amount every month is the part most people never manage. A plan adds the other half: what it's for, and when you'll need it.",g:'principles',lead:'book',b:'Ready to put your money to work towards something?'},
    {id:'mix',beat:"A bit of everything is how a lot of portfolios end up, and that's normal. Giving each holding a purpose is what turns a collection into a plan.",key:"turns a collection into a plan",when:is(1,'mix'),stg:'4, Investment Philosophy',h:'A bit of everything is how portfolios drift.',p:'Without a purpose for each holding, nothing tells you what to keep, add or leave. A plan sets the order and the reason.',g:'principles',lead:'book',b:"Want the reasons written down? Get in touch and we'll do it together!"},
    {id:'done',beat:"You've done the work yourself, and that matters. What it needs now is a plan around it, so all that effort is pulling in one direction.",key:"pulling in one direction",when:yes,stg:'4, Investment Philosophy',h:"You've done the work. The gap is the plan around it.",p:"Knowing how to invest is half of it. The other half is how it fits your goals, your taxes and your timeline.",g:'tax',lead:'book',b:"Want a second pair of eyes on it? Let's take a look together!"}],
  sq:[
    {id:'why',q:'Why did you choose your approach?',o:[['It sounded safe','safe'],['It promised good returns','returns'],['It was simple','simple'],['It matched what I believe in','belief'],['I am not sure I chose it','x']]},
    {id:'howlong',q:'How long have you been investing this way?',o:[['Under a year','u1'],['1-3 years','y13'],['More than 3 years','y3p']]},
    {id:'share',q:'How much of your savings is invested?',o:[['Most of it','most'],['About half','half'],['A small part','small']]},
    FALL([['Buy more','more']]),
    HELP],
  sh:[
    {when:sv('fall','sell'),h:'How you react to a fall is part of your strategy.',t:'Selling in a fall turns a paper loss into a real one. A plan decides in advance what a fall means for you.'},
    {when:sv('fall','more'),h:'Buying more needs spare money, not borrowed nerve.',t:"Adding in a fall only works with cash you don't need elsewhere. That's a decision about your emergency fund first."},
    {when:sv('fall','none'),h:'Not knowing is the most useful answer.',t:"Nobody knows how they'll react until it happens. A plan means you don't have to find out in the moment."},
    {when:sv('why','safe'),h:'No investment is safe by itself. Safety comes from structure.',t:"Risk is managed by how things fit together: time, spread and cost. It isn't a feature of any one holding."},
    {when:sv('why','returns'),h:'Returns are a result, not a strategy.',t:"A promised return tells you what happened to someone else. A strategy tells you what you'll do when it doesn't repeat."},
    {when:sv('why','simple'),h:'Simple is a good filter. It still needs a destination.',t:"A simple approach is easier to stick with. What it's for, and by when, is what makes it a plan."},
    {when:sv('why','belief'),h:'Values are a strong reason. A plan checks the numbers too.',t:'Investing by conviction works when the amounts and the timeline are set as carefully as the beliefs.'},
    {when:sv('why','x'),h:'Not choosing is the most common strategy there is.',t:'Without a reason behind each holding, the market makes the decisions. A plan puts them back with you.'}]
}
};
})();
