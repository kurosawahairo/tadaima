/* ============================================================
 * ただいま。 — endings. No verdicts, no scores. Only the days that follow.
 * ============================================================ */
(function (root) {
  'use strict';
  const TS = root.TADAIMA_STORY = root.TADAIMA_STORY || {};
  const L = () => root.TADAIMA_LOGIC;
  const N = t => ['n', t], S = (w, t) => ['s', w, t], T = t => ['t', t];
  const X = (cond, ...beats) => (cond ? beats : []);

  function key(id, c) { const st = L().personState(id, c.o, c.mem); return st && st.key; }

  function epilogueA(c) {
    const mem = c.mem;
    switch (key('A', c)) {
      case 'open': return [['bg', 'cafe2026', { people: ['F'] }], N('日曜日の夕方、俺は店のカウンターに座る。父は何も聞かずに、カレーを出す。'), N('「おかえり」と言う声は、10年前より、少し低い。')];
      case 'closed': return [['bg', 'apartment'], N('父は、スーパーの品出しを続けている。'), N('日曜日だけ、俺の部屋に来て、黙ってカレーを作る。店をやめてから、初めて作ったのだという。')];
      case 'injured': return mem.K_backForFather
        ? [['bg', 'apartment'], N('父のアパートで、俺は初めて聞いた。'), S('とおる', '……父さん。何を、謝ってたんだ'), N('父は長い時間をかけて、話した。りょうたのこと。帳簿のこと。葬式の日に、黙っていたこと。'), N('話し終えて、父は泣いた。俺も泣いた。母が死んでから、初めてだった。')]
        : [['bg', 'apartment'], N('父は、今日も「すまん」と言う。'), N('俺は、まだ、何がとは聞けない。それでも、毎週会いに行くことにした。')];
      default: return [['bg', 'grave'], N('月に一度、父の墓に行く。'), N('帰りに、商店街の喫茶店でカレーを食べる。父の味とは、少し違う。')];
    }
  }
  function epilogueB(c) {
    const o = c.o;
    switch (key('B', c)) {
      case 'together': return [['bg', 'street_night'], N('みなみは、今も保育園で、出口に立つ練習を子どもたちとしている。'), N('帰ったら、どうしたいか聞くことにしている。今日の夕飯のことでも、来年のことでも。')];
      case 'heard_grief': return o.Rdead
        ? [['bg', 'lamp_lot'], N('みなみとは、ときどき会う。'), N('りょうたの命日には、二人で街灯の下に立つ。何も言わずに。')]
        : [['bg', 'street_night'], N('みなみとは、ときどき会って、父の話をする。')];
      case 'hurt': return [['bg', 'street_night'], N('みなみの番号は、もう消した。'), N('「ずるいよ」と言った声を、ときどき思い出す。')];
      case 'letgo': return [['bg', 'street_night'], N('みなみには、一度だけ手紙を書いた。返事は来ていない。'), N('それでいい、と思えるようになるまで、もう少しかかる。')];
      case 'parted': return [['bg', 'street_night'], N('みなみが園長をしている保育園の前を、一度だけ通った。'), N('子どもたちが、出口に並ぶ練習をしていた。')];
      default: return o.Rdead
        ? [['bg', 'street_night'], N('みなみとは、もう会わない。'), N('指輪は、まだ引き出しの中にある。')]
        : [['bg', 'street_night'], N('みなみとは、たまに商店街で顔を合わせる。'), N('お互い、あの日のことは話さない。')];
    }
  }
  function epilogueC(c) {
    const o = c.o, u = c.mem.unlocked;
    switch (key('C', c)) {
      case 'happy_full': return [['bg', 'gallery'], N('りょうたは、今日もどこかで、誰かの「ただいま」を撮っている。'), N('その額は、全部、姉の手作りだ。')];
      case 'happy_posthumous': return [['bg', 'gallery'], N('りょうたは、今日もどこかで、誰もいない街灯を撮っている。')];
      case 'free_estranged': return [['bg', 'street_night'], N('りょうたの写真館には、ときどき顔を出す。'), N(u ? 'あいつの姉の話を、俺はまだ、りょうたにできずにいる。' : 'あいつの姉の話は、まだできない。')];
      case 'dead_rescue': case 'dead_both': return [['bg', 'grave'], N('りょうたのいない10年が、これからも続いていく。'), ...X(u && !o.Kdead, N('りょうたの最後の一枚は、あの人の店の壁に掛かっている。'))];
      default: return [['bg', 'street_night'], N('りょうたのカメラは、押し入れにしまわれたままだ。'), N('いつか、出させてやりたいと思う。俺に何ができるのかは、わからない。')];
    }
  }
  function epilogueD(c) {
    if (!c.mem.unlocked) return [];
    switch (key('D', c)) {
      case 'estranged': return [['bg', 'frame_shop'], N('駅裏の額縁店の前を通るとき、俺は少しだけ歩く速さを落とす。'), N('12枚の額は、まだ壁に立てかけてある。')];
      case 'rdead': return [['bg', 'lamp_lot', { flowers: 'white' }], N('毎年12月5日、18時1分。今年から、俺もその時刻に、街灯の下へ行く。'), N('あきさんは、驚いた顔をして、それから、少しだけ頭を下げた。'), N('俺も、頭を下げた。10年分。')];
      case 'rdead_gave': return [['bg', 'gallery'], N('あの人がりょうたの写真を掛けたギャラリーで、俺は初めて、あの人とちゃんと話をした。'), N('りょうたが封筒を読んで笑った顔を、あの人は、一生忘れないと言った。')];
      case 'dead_search': return [['bg', 'lamp_lot', { flowers: 'frame' }], N('18時1分。俺は、街灯の下に花を置く。'), N('りょうたは、18時5分に来る。電話が鳴った時刻に。')];
      case 'dead_misled': return [['bg', 'lamp_lot', { flowers: 'frame' }], N('18時1分。俺は、街灯の下に花を置く。'), N('「中にいます」と言った自分の声を、俺は、忘れない。')];
      default: return [];
    }
  }

  function titleFor(c) {
    const o = c.o;
    if (!c.mem.unlocked && o.Kdead && !o.Rdead && !o.Fdead) return '白い花';
    const w0like = key('A', c) === 'injured' && o.Rdead && key('B', c) === 'ring';
    if (w0like) return '10年目の雨';
    if (o.Rdead) return '最後の一枚';
    if (o.Fdead) return '消えた灯り';
    if (c.mem.unlocked && !o.Kdead && !o.reconciled) return '渡せなかった手紙';
    if (o.Kdead && c.mem.unlocked) return '白い封筒';
    return '続いていく日々';
  }

  function closing(c) {
    const o = c.o;
    const open = key('A', c) === 'open';
    const out = [['fx', 'cut'], ['bg', open ? 'lamp_cafe' : 'lamp_lot', { flowers: TS.flowerKind(o, c.mem) }], ['amb', 'rain2026_light']];
    out.push(N('12月5日の夜。街灯の下で、古い携帯を握る。'));
    out.push(N('もう、鳴らない。'));
    if (open) {
      out.push(N('通りの向かいで、店の灯りが四角く光っている。'));
      out.push(S('ひでかず', 'おう。……そんなとこで何してる。おかえり'));
      out.push(N('返事をする前に、少しだけ、迷った。'));
    }
    const known = o.Rdead || o.Fdead || (c.mem.unlocked && o.Kdead);
    const hidden = !c.mem.unlocked && o.Kdead && !known;
    if (known) out.push(T('帰ってこなかった人がいる。帰ってきた俺がいる。その間にあるものに、まだ名前をつけられない。'));
    else if (hidden) out.push(T('父も、みなみも、りょうたも、生きている。……それなのに、街灯の下の白い花が誰のためのものなのか、俺は最後まで知らなかった。'));
    else if (!open) out.push(T('誰も死ななかった。それだけでは埋まらないものが、この世界には、まだ残っている。'));
    return out;
  }

  /* ---------- all four ---------- */
  function endingAll(c) {
    const mem = c.mem;
    return {
      title: 'ただいま。',
      beats: [
        ['fx', 'black'], ['amb', 'rain2026_light'],
        N('古い携帯の電源を、切った。'),
        ['card', '2026年12月5日', '18時42分'],
        ['bg', 'lamp_cafe', { flowers: 'none' }],
        N('街灯の下には、何もない。花も、傘も。'),
        N('通りの向かいで、店の窓が四角く光っている。'),
        N('扉に、手をかける。'),
        ['sfx', 'bell'], ['bg', 'cafe2026', { people: ['F', 'M', 'R', 'K'] }], ['amb', 'cafe2026'],
        S('ひでかず', 'おう。おかえり'),
        N('父がいる。カウンターの中に。'),
        N('窓際の席に、みなみ。カメラを構えたりょうた。カウンターの一番端に、あきさん。'),
        ['fx', 'hush'],
        S('とおる', '……ただいま'),
        ['title', 'ただいま。'],
        ['fx', 'unhush'],
        ['sfx', 'shutter'],
        S('りょうた', '……10年かかったな'),
        S('りょうた', 'いや、何言ってんだ俺。毎週来てんのにな'),
        N('りょうたが首をかしげる。この世界の俺は、毎週ここに帰ってきているらしい。'),
        N('みなみがコーヒーを運んでくる。左手で、指輪が光る。'),
        N('あきさんが、りょうたの手からカメラを取り上げて、こちらに向けた。'),
        S('あき', 'あんたも入りなさい。撮る側ばっかりじゃ、あんたの写真が一枚も残らないでしょ'),
        S('りょうた', '……いいって、俺は'),
        N('りょうたが、俺の隣に押し込まれる。シャッターの音。'),
        ['sfx', 'shutter'],
        T('りょうたが写っている写真は、驚くほど少なかった。前の世界では。'),
        T('礼を言いたかった。でも、何に対して？'),
        T('この世界で、この人は何もしていない。誰も死ななかったから、誰の罪も引き受けていない。'),
        S('とおる', '……あきさん'),
        S('あき', 'ん？'),
        S('とおる', 'もし、あの日……誰かが死んでたら。どうしてたと思う？'),
        N('彼女は少し考えて、笑った。'),
        S('あき', 'たぶん、全部、自分のせいにしたと思う'),
        S('あき', 'そういうの、得意だから'),
        T('知っている。あなたは本当に、そうした。この世界の誰も知らない場所で、10年間。'),
        ...X(mem.K_devotion, T('父の代わりに。俺の代わりに。みなみの代わりに。自分の分だけを本当のことにして、残りを全部、黙って引き受けた。')),
        ...X(mem.K_lastFrame, T('あの日の最後の一枚。街灯の下の、傘の人。りょうたは、ちゃんと見ていた。')),
        ['fx', 'cut'],
        ['bg', 'room_night'], ['amb', 'room'],
        N('その夜、古い携帯のメモ帳を開いた。'),
        ['memo', '23:58', '今日、何度も、俺じゃない誰かが俺の声で話した。知らない人みたいに優しいことを言った。りょうたの姉さんにまで。……誰だか知らない。でも、あれは本当は、俺が言わなきゃいけなかった言葉だ。この先は、俺が言うよ。'],
        T('10年前の俺が、あの夜に書いたメモだった。'),
        N('……少しずつ、思い出せなくなっていくものがある。'),
        N('父の火傷の痕。返された指輪。街灯の下の、白い花。'),
        N('かわりに、知らない10年が、指先から流れ込んでくる。'),
        T('この世界の俺が、生きてきた10年だ。'),
      ],
      finalChoice: {
        prompt: '',
        options: [
          { id: 'keep', t: '覚えている' },
          { id: 'release', t: '手放す' },
        ],
        after: {
          keep: [
            T('手放さない。'),
            T('誰にも話せない10年を、俺は持っていく。あの人が一人で背負った10年の、せめて半分を。'),
            ['fx', 'cut'],
            ['card', 'それから', '毎年　12月5日'],
            ['bg', 'lamp_cafe', { flowers: 'none' }], ['amb', 'rain2026_light'],
            N('18時1分。'),
            N('俺は街灯の下に立つ。花は置かない。誰も死ななかったから。'),
            N('ただ、少しのあいだ、そこに立っている。'),
            N('店の扉が開いて、あきさんが顔を出す。'),
            S('あき', '薪瀬くん、また外にいる。……入らないの？'),
            S('とおる', '……今、行く'),
            ['amb', 'clear'],
            N('雨は、やんでいた。'),
          ],
          release: [
            T('……いいよ。返す。'),
            T('この人生は、あの夜、止まった電車の中で怯えていた、あいつのものだ。'),
            ['fx', 'whiteslow'],
            ['card', '翌朝'],
            ['bg', 'room_morning'], ['amb', 'morning'],
            S('みなみ', 'おはよう。……ねえ、昨日、なんで泣いてたの？'),
            S('とおる', '……泣いてた？'),
            S('みなみ', 'お店で。あきさんの顔見て、急に'),
            S('とおる', '……さあ。何か、大事なことを、忘れた気がする'),
            N('窓の外を、あきさんが通り過ぎていく。なぜか、頭を下げたくなった。'),
            N('理由は、わからない。'),
            N('雨は、やんでいた。'),
          ],
        },
      },
    };
  }

  /* ---------- three, and the fourth chair ---------- */
  function endingFourth(c) {
    return {
      title: '四つ目の椅子',
      beats: [
        ['fx', 'black'], ['amb', 'cafe2026'],
        N('古い携帯の電源を、切った。'),
        N('この世界で、生きていくことにした。'),
        ['card', 'それから'],
        ['bg', 'cafe2026', { people: ['F', 'M', 'R'] }],
        N('父の店。みなみの指輪。りょうたの写真。俺が欲しかったものは、全部ここにある。'),
        N('カウンターの一番端の席には、誰も座らない。'),
        S('ひでかず', 'あきちゃんの席だ'),
        N('父は毎日、そこに水を置く。'),
        N('そして閉店のとき、必ず店の灯りを消すようになった。あの日から、ずっと。'),
        ['fx', 'cut'],
        ['card', '毎年　12月5日'],
        ['bg', 'lamp_cafe', { flowers: 'frame' }], ['amb', 'rain2026'],
        N('18時1分。俺は、街灯の下に花を置く。'),
        N('りょうたは、18時5分に来る。電話が鳴った時刻に。'),
        N('俺たちは、そこで少しだけ話して、灯りの消えた店の前を、別々に帰る。'),
        T('あの人が待っていた場所に、今は、俺たちが立っている。'),
      ],
    };
  }

  /* ---------- everything else: composed from the people ---------- */
  function endingCompose(c) {
    const beats = [
      ['fx', 'black'], ['amb', 'rain2026_light'],
      N('古い携帯の電源を、切った。'),
      N('この世界で、生きていくことにした。'),
      ['card', 'それから'],
      ...epilogueA(c), ['fx', 'cut'],
      ...epilogueB(c), ['fx', 'cut'],
      ...epilogueC(c),
    ];
    const d = epilogueD(c);
    if (d.length) beats.push(['fx', 'cut'], ...d);
    beats.push(...closing(c));
    return { title: titleFor(c), beats };
  }

  TS.ending = function (c) {
    const o = c.o;
    if (c.mem.unlocked && L().allABCD(o)) return endingAll(c);
    if (L().allABC(o) && o.Kdead && c.mem.unlocked) return endingFourth(c);
    return endingCompose(c);
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
