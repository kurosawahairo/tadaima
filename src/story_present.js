/* ============================================================
 * ただいま。 — the present (2026-12-05, 18:42) in whatever world exists now
 * ============================================================ */
(function (root) {
  'use strict';
  const TS = root.TADAIMA_STORY = root.TADAIMA_STORY || {};
  const L = () => root.TADAIMA_LOGIC;
  const N = t => ['n', t], S = (w, t) => ['s', w, t], T = t => ['t', t];
  const X = (cond, ...beats) => (cond ? beats : []);

  /* ---------- signatures: what counts as "changed" for a person ---------- */
  function sig(id, o, mem) {
    const st = L().personState(id, o, mem);
    if (!st) return null;
    switch (id) {
      case 'A': return st.key + '|' + o.ledger + '|' + o.loc.F;
      case 'B': return st.key + '|' + o.b.go + '|' + o.b.heard;
      case 'C': return st.key + '|' + o.Rpre + '|' + o.Rfree;
      case 'D': return st.key + '|' + (o.met ? o.metWhere : '');
    }
  }
  TS.sig = sig;

  /* ---------- the lamp, the first thing he sees ---------- */
  function lampScene(c) {
    const o = c.o, mem = c.mem;
    const open = L().personState('A', o, mem).key === 'open';
    const b = [['bg', open ? 'lamp_cafe' : 'lamp_lot', { flowers: flowerKind(o, mem) }], ['amb', 'rain2026']];
    if (open) b.push(N('街灯の向こうに、灯りがあった。喫茶めぐり。焼けたはずの店が、少しだけ新しい木の色で、そこに建っている。'));
    else b.push(N('街灯の向こうは、駐車場のままだった。'));
    const fk = flowerKind(o, mem);
    if (fk === 'none') {
      b.push(N('街灯の根元には、何もなかった。'));
      if (c.firstResult || c.prevFlowers !== 'none') b.push(T('花がない。10年間、毎年そこにあったものが。'));
    } else if (fk === 'white') {
      b.push(N(mem.unlocked ? '街灯の根元に、白い花。……今年も、あきさんが先に来たのだろう。' : '街灯の根元に、白い花。……今年も、あの人が先に来たらしい。'));
    } else if (fk === 'coffee') {
      b.push(N('街灯の根元に、花と、缶コーヒーが一本。父が好きだった銘柄だ。'));
    } else if (fk === 'two') {
      b.push(N('街灯の根元に、花束が二つ。'));
    } else if (fk === 'unknown') {
      b.push(N('街灯の根元に、白い花が置いてある。'));
      b.push(T('……誰のための花だろう。この世界では、あの火事で死んだ人は、いないはずなのに。'));
    } else if (fk === 'frame') {
      b.push(N('街灯の根元に、白い花と、小さな額。……りょうたが置いたのだろう。'));
    }
    return b;
  }
  function flowerKind(o, mem) {
    if (o.Fdead && o.Rdead) return 'two';
    if (o.Rdead) return 'white';
    if (o.Fdead) return 'coffee';
    if (o.Kdead) return mem.unlocked ? 'frame' : 'unknown';
    return 'none';
  }
  TS.flowerKind = flowerKind;


  /* ---------- what happened that night, as people tell it ---------- */
  function guestNames(o, mem) {
    return o.guests.map(g => ({ M: 'みなみ', R: 'りょうた', K: mem.unlocked ? 'あきちゃん' : null })[g]).filter(Boolean).join('と');
  }
  function fatherCause(o, mem) {
    if (o.loc.F !== 'cafe' || o.Fstays) return [];
    if (!o.guests.length) return [S('ひでかず', 'あの日はな、店に俺しかいなかったんだ。煙の匂いがして、棚の帳簿をつかんで、表に出た')];
    return [S('ひでかず', `あの日は、${guestNames(o, mem)}を先に表へ出して、レジ横の帳簿を抱えて、俺もすぐ出た`)];
  }
  function misakiCause(o) {
    const M = o.loc.M;
    if (M === 'cafe' && !o.Fstays) return [N(o.loc.F === 'cafe' ? 'あの日、みなみは店にいた。父に急かされて、表へ出たという。' : 'あの日、みなみは店にいた。煙に気づいて、自分で表へ出たという。')];
    if (M === 'station') {
      if (o.MwithR) return [N('あの日、みなみは、りょうたに連れられて、駅で俺を待っていたという。')];
      if (o.FleftWith === 'M') return [N('あの日、みなみは父と一本の傘を分け合って、駅まで俺を迎えに来ていたという。')];
      return [N('あの日、みなみは駅の改札の前で、俺を待っていたという。')];
    }
    return [];
  }
  function renCause(o) {
    if (o.Rdead) return [];
    const R = o.loc.R;
    if (R === 'station' && o.c.aff !== 'photo') return [N('あの日、りょうたは、みなみを追いかけて、駅にいたという。')];
    if (R === 'mhome') return [N('あの日、りょうたは、みなみを追いかけて、彼女の部屋の前にいたという。')];
    if (R === 'cafe') return [N(o.loc.F === 'cafe' ? 'あの日、りょうたは店にいた。父に背中を押されて、表へ出たという。' : 'あの日、りょうたは店にいた。煙に気づいて、自分で表へ出たという。')];
    if (R === 'lamp') return [N('あの日、りょうたは店の前の街灯の下で、姉と話していたという。')];
    return [];
  }
  function makotoCause(o) {
    if (o.Kdead) return [];
    if (o.reconciled) {
      return [N(({
        inside: 'あの日、彼女は店に入って、窓際のりょうたに封筒を渡したという。火が出たのは、その少しあとだった。',
        station: 'あの日、彼女は駅まで歩いて、改札の前でりょうたに封筒を渡したという。',
        lamp: 'あの日、りょうたが店から出てきて、街灯の下で封筒を受け取ったという。',
        door: 'あの日、店の前でりょうたとぶつかりそうになって、そのまま封筒を渡したという。',
        fire: 'あの日、煙の中から出てきたりょうたに駆け寄って、そこで封筒を渡したという。',
      })[o.metWhere] || 'あの日、彼女はりょうたに封筒を渡せたという。')];
    }
    if (o.Kfled) return [N('あの日、彼女は店の前まで来て、出てきたりょうたの顔を見るなり、帰ってしまったという。')];
    const K = o.loc.K;
    if (K === 'station') return [N('あの日、彼女は駅まで行ったが、りょうたには会えなかったという。')];
    if (K === 'away') return [N('あの日、彼女は電話のあと、店には入らずに帰ったという。封筒は、鞄に入ったままだった。')];
    if (K === 'cafe') return [N('あの日、彼女は店に入ったが、りょうたはいなかったという。')];
    if (K === 'lamp' && o.prepared && !o.met) return [N('あの日、彼女は街灯の下で、ずっと待っていたという。りょうたは、来なかった。')];
    if (K === 'lamp') return [N(o.inside.includes('R') ? 'あの日、彼女は街灯の下にいた。表に出てきたりょうたに駆け寄ったが、封筒は渡せなかったという。' : 'あの日、彼女は街灯の下にいた。店から出てきた人に、りょうたの居場所を聞いたという。')];
    return [];
  }

  /* ---------- ひでかず ---------- */
  function father(c) {
    const o = c.o, a = o.a, mem = c.mem, st = L().personState('A', o, mem);
    switch (st.key) {
      case 'open': return [
        ['bg', 'cafe2026', { people: ['F'] }], ['amb', 'cafe2026'],
        N('扉を開けると、ベルが鳴った。'), ['sfx', 'bell'],
        S('ひでかず', 'おう。おかえり'),
        N('父が、カウンターの中にいた。白髪が増えて、背中が少し丸くなって、それでも鍋をかき回す手つきは、10年前と同じだった。'),
        T('「おかえり」と言われたのは、10年ぶりだった。'),
        ...fatherCause(o, mem),
        ...(o.ledger === 'saved'
          ? [N(o.loc.F === 'station' ? 'レジの横に、黒い表紙の帳簿。父は今も毎晩、それを開いている。' : 'レジの横に、黒い表紙の帳簿。煤で汚れた背表紙を、父は今も毎晩開いている。')]
          : [N('帳簿は、あの火事で燃えたらしい。父は新しいノートに、一から数字を書いている。'), S('ひでかず', '母さんの字は、もうないけどな。……まあ、覚えてるさ')]),
        ...(a.go
          ? [S('ひでかず', 'お前にあの日、迎えに来いなんて言われてな。店を空けたのは、後にも先にも、あの一回きりだ'), S('ひでかず', '改札で、お前、泣いてたぞ')]
          : (a.ledger ? [S('ひでかず', '帳簿が手元にあったのは、お前が置いとけなんて言うからだ。……妙な電話だったな')] : [])),
        ...X(o.Kdead && !mem.unlocked, N('カウンターの一番端に、誰も座らない席がある。父はそこにだけ、毎日、水の入ったグラスを置く。'), T('……母さんの席だろうか。')),
        ...X(o.Kdead && mem.unlocked, N('カウンターの一番端の席に、父は今日も水を置いた。'), S('ひでかず', '……あきちゃんの席だ')),
      ];
      case 'closed': return [
        ['bg', 'street_night'], ['amb', 'street'],
        N('父は、駅向こうのスーパーで、品出しの仕事をしていた。'),
        N('店は、火事のあと、建て直さなかったという。'),
        S('ひでかず', 'どうせ年内で閉めるつもりだったからな'),
        S('ひでかず', 'お前の言う通りにしたんだ。……これで、よかったんだろ'),
        N('責める口調ではなかった。それが、かえって堪えた。'),
        N('父はもう、料理をしない。'),
        ...fatherCause(o, mem),
        ...X(a.go, S('ひでかず', 'あの日、お前を迎えに行ったのが、店を空けた最初で最後だ。……おかしなもんだな')),
        ...X(o.ledger === 'saved', N('帳簿は、押し入れの奥にしまってあるらしい。')),
        ...X(o.Kdead && mem.unlocked, S('ひでかず', '……あきちゃんのことは、今でも夢に見る')),
      ];
      case 'injured': return [
        ['bg', 'apartment'], ['amb', 'room'],
        N('父のアパートは、10年前と同じ匂いがした。'),
        S('ひでかず', '……すまんな'),
        N('何に謝っているのか、俺は今も聞けずにいる。'),
        N('両手の、火傷の痕。半分焼けた帳簿は、棚の上で、ずっと閉じられたままだ。'),
        ...X(mem.K_backForFather, T('今は知っている。りょうたは、この人を助けに戻ったのだ。この人はそれを、10年、一人で抱えている。')),
      ];
      case 'dead_alone': return [
        ['bg', 'grave'], ['amb', 'grave'],
        N('父の墓は、母の隣にあった。'),
        N('あの日、父は客を先に逃がして、帳簿を取りに奥へ戻り、出てこなかったという。'),
        ...(o.voice ? [N('みなみは、出口で父を呼び続けた。声は、届かなかった。')] : [N('出口には、誰もいなかった。')]),
        N('帳簿は、見つからなかった。'),
        T('……10年前、父が生きて出てこられたのは、誰かが中から連れ出したからだ。この世界では、それをする人が、表にいなかった。'),
      ];
      case 'dead_with_R': return [
        ['bg', 'grave'], ['amb', 'grave'],
        N('図書館の縮刷版に、10年前の記事が残っていた。'),
        N('『喫茶店火災　店主と、救助に戻った男性が死亡』'),
        N('救助に戻った男性。……りょうただ。'),
        N('りょうたは、父を助けに戻った。そして、二人とも出てこなかった。'),
        ...X(!o.voice, N('出口で、二人を呼ぶ声はなかった。')),
        ['learn', 'K_backForFather'],
        T('10年前の世界でも、りょうたは父のために戻ったのだ。俺は、それを知らなかった。'),
      ];
    }
    return [];
  }

  /* ---------- みなみ ---------- */
  function misaki(c) {
    const o = c.o, b = o.b, mem = c.mem, st = L().personState('B', o, mem);
    switch (st.key) {
      case 'together': return [
        ['bg', 'street_night'], ['amb', 'street'],
        N('携帯が鳴った。今の携帯だ。「みなみ」と出ている。登録名の横に、見覚えのない小さな絵文字。'),
        ['sfx', 'vibrate'],
        S('みなみ', 'もう着いた？　お父さんのとこ寄ってから帰るんでしょ。今日はカレーだって'),
        T('……帰る。どこに？'),
        ...misakiCause(o),
        ...(b.go === 'station'
          ? [N('話しているうちに、少しずつわかった。あの日、駅の改札の前で、俺たちは1時間話したらしい。'),
             N('みなみは東京に行かなかった。俺が、こっちに戻ってきた。'),
             S('みなみ', 'ねえ、覚えてる？　あの日、とおるが初めて、どうしたいって聞いたの'),
             S('みなみ', 'あれがなかったら、私、たぶん今ここにいないよ')]
          : [N('火事のあと、焼け跡の前で、俺たちは朝まで話したらしい。'),
             N('指輪を受け取ったのは、それから1年後だったという。'),
             S('みなみ', 'ちゃんと考えてから決めたかったの。……あなたが、待っててくれたから')]),
        N('左手の薬指に、指輪があった。俺の指にも。'),
        T('10年前に、渡しそびれた指輪だった。'),
      ];
      case 'heard_grief': {
        const out = [['bg', 'street_night'], ['amb', 'street'], N('みなみとは、今もときどき会う。恋人ではない。あの日のあと、二人で話して、そう決めたらしい。')];
        if (o.Rdead) {
          out.push(S('みなみ', 'りょうたくんのこと、ずっと言えなかったことがあるの'));
          if (o.Rcause === 'rescue') out.push(S('みなみ', 'あの日、りょうたくんは、お父さんを助けに戻ったんだよ。私は出口で、お父さんを呼んでた。りょうたくんはお父さんを押し出して……そこで、天井が'));
          else out.push(S('みなみ', 'りょうたくんは、お父さんを助けに戻ったの。……私があのとき出口にいたらって、今も思う'));
          out.push(['learn', 'K_backForFather']);
          out.push(S('みなみ', 'あきさんが葬式で言ったこと。……あれが全部じゃないって、私、知ってた。言えなかった。ごめんね'));
          out.push(T('……全部じゃない。'));
        } else if (o.Fdead) {
          out.push(o.voice ? S('みなみ', 'お父さんのこと……私、出口で呼んでたの。ずっと') : S('みなみ', '私があのまま店にいたら、って、今も思う'));
        }
        return out;
      }
      case 'hurt': return [
        ['bg', 'street_night'], ['amb', 'street'],
        N('みなみとは、あの日きりだった。'),
        N('泣きながら店を出ていった彼女は、それから一度も、俺の電話に出なかった。'),
        ...X(o.Rpre === 'mhome' && !o.Rdead, N('あの夜は、りょうたがずっと、彼女の部屋の前にいたらしい。')),
        N('今は結婚して、隣の県に住んでいると、人づてに聞いた。'),
        T('ずるいよ、と彼女は言った。いつも、決めてから言う、と。'),
      ];
      case 'letgo': return [
        ['bg', 'street_night'], ['amb', 'street'],
        N('みなみは、あの日、静かに店を出た。'),
        ...((o.Fdead || o.Rdead)
          ? [N('避難訓練のある日は、今も仕事を休むのだと、人づてに聞いた。'),
             N('一度だけ届いた手紙に、こう書いてあった。'),
             N('「私があのまま店にいたら、出口で、声を出せたのに」')]
          : [N('それきり、会っていない。'), T('とおるらしいね、最後まで。——それが、彼女の最後の言葉だった。')]),
      ];
      case 'parted': return [
        ['bg', 'station'], ['amb', 'station'],
        N('みなみとは、あの日、駅で別れた。'),
        N('改札の前で、彼女は「終わりにしよう」と言った。俺は、指輪の入った紙袋を、最後まで出せなかった。'),
        N('今は、隣の市の保育園で、園長をしているらしい。'),
        T('彼女は駅まで来てくれた。俺が呼んだから。……何を話したかったのかは、結局、聞かないままだった。'),
      ];
      case 'ring': return o.Rdead ? [
        ['bg', 'street_night'], ['amb', 'street'],
        N('みなみとは、9年、連絡を取っていない。'),
        N('指輪を返されたきりだ。人づてに、まだ保育園にいると聞いた。'),
      ] : [
        ['bg', 'street_night'], ['amb', 'street'],
        ...misakiCause(o),
        N('火事のあと、みなみは俺のプロポーズを受けた。'),
        N('そして半年後、指輪を返しにきた。'),
        S('みなみ', 'あの日ね。本当は、別れるつもりで、あの店に行ったの'),
        S('みなみ', '火事があって、みんな無事で、とおるが泣いてて。……言えなかった'),
        ['learn', 'K_breakup'],
      ];
    }
    return [];
  }

  /* ---------- りょうた ---------- */
  function ren(c) {
    const o = c.o, mem = c.mem, st = L().personState('C', o, mem);
    const unlocked = !!mem.unlocked;
    switch (st.key) {
      case 'happy_full': return [
        ['bg', 'gallery'], ['amb', 'gallery'],
        N('りょうたから、個展の案内が届いていた。今年で6回目らしい。'),
        ...renCause(o),
        N('会場の写真は、どれも「ただいま」の瞬間だった。扉を開ける人。改札を抜ける人。'),
        N('額縁の裏に、小さく『額装　高橋あき』。'),
        S('りょうた', '姉ちゃんがさ、額は全部自分で作るって聞かないんだよ。毎回、指を絆創膏だらけにして'),
        ['sfx', 'shutter'],
        N('りょうたのカメラが、俺に向いていた。'),
        S('りょうた', '……いい顔すんじゃん'),
      ];
      case 'happy_posthumous': return [
        ['bg', 'gallery'], ['amb', 'gallery'],
        N('りょうたから、個展の案内が届いていた。題は『待つ人』。'),
        N('写真は、どれも夜の街灯だった。雨の日の、誰もいない街灯の下。'),
        S('りょうた', 'あの日の一枚から、全部始まったんだよ'),
        N(`駅の改札。10年前の俺が、${[o.loc.F === 'station' ? '父' : null, o.loc.M === 'station' ? 'みなみ' : null].filter(Boolean).join('と') || '誰か'}に囲まれて、泣き笑いの顔をしている。『ただいま』と題がついていた。`),
        S('りょうた', 'お前が改札から出てきたの、18時36分。今でも覚えてる'),
        ['sfx', 'vibrate'],
        N('りょうたの携帯が鳴った。りょうたは、一回目の呼び出し音で出た。'),
        unlocked ? T('りょうたが電話に必ず一回で出るようになった理由を、今の俺は知っている。') : T('……昔は、平気で3日返事をよこさないやつだったのに。'),
      ];
      case 'free_estranged': return [
        ['bg', 'street_night'], ['amb', 'street'],
        ...renCause(o),
        N('りょうたは、駅前の写真館を継いでいた。七五三と、成人式と、証明写真。'),
        S('りょうた', '自分の撮りたいもんは、まあ、たまにな'),
        N('姉の話になると、りょうたは黙る。'),
        S('りょうた', '……あの日さ、姉ちゃん、何か渡したそうにしてたらしいんだよ。結局、もらってないけど'),
        unlocked ? T('白い封筒だ。あの人は、それを渡せなかった。') : T('りょうたと姉のあいだに、何かが届いていない。……あの人の番号すら、俺は知らない。'),
      ];
      case 'unfree': return [
        ['bg', 'street_night'], ['amb', 'street'],
        ...renCause(o),
        N('りょうたは、写真をやめていた。地元の印刷会社に勤めて、8年になるという。'),
        S('りょうた', '向いてなかったんだよ。……姉ちゃんも、安心してるし'),
        N('首に、カメラはなかった。'),
        ...X(o.c.keep, S('りょうた', 'お前の頼み事ばっかり聞いてたらさ。自分が何を撮りたかったのか、忘れちまった')),
      ];
      case 'unfree_kdead': return [
        ['bg', 'street_night'], ['amb', 'street'],
        ...renCause(o),
        N('りょうたは、写真をやめていた。'),
        N('理由を聞くと、りょうたは笑ってごまかした。'),
        ['sfx', 'vibrate'],
        N('りょうたの携帯が鳴った。りょうたは、一回目の呼び出し音で出た。'),
        unlocked ? T('……姉の最後の電話に、出なかったからだ。') : T('……昔は、平気で3日返事をよこさないやつだったのに。'),
      ];
      case 'unfree_reconciled': return [
        ['bg', 'street_night'], ['amb', 'street'],
        ...renCause(o),
        N('りょうたは、印刷会社で働きながら、週末だけ写真を撮っている。'),
        S('りょうた', '姉ちゃんがさ、撮れ撮れってうるさいんだよ。……でも、何撮ったらいいのか、もうよくわかんなくて'),
      ];
      case 'dead_rescue': return [
        ['bg', 'grave'], ['amb', 'grave'],
        N('りょうたの墓には、今年も、誰かが先に来ていた。'),
        ...(unlocked && o.reconciledThenLost
          ? [N('墓前に、小さな額が置いてある。中身は、りょうたの撮った写真だった。額装は、あきさんの手だろう。')]
          : [N(unlocked ? '白い花。……あきさんだ。' : '白い花。……あの人だろう。')]),
        ...X(mem.K_backForFather, T('りょうたは、父を助けに戻った。父は、それを一度も俺に言わなかった。')),
      ];
      case 'dead_both': return [
        ['bg', 'grave'], ['amb', 'grave'],
        N('りょうたの墓は、父の墓と、同じ寺にある。'),
        N('並んだ二つの墓石に、同じ日付が刻まれている。'),
      ];
    }
    return [];
  }

  /* ---------- あき (only after the reveal) ---------- */
  function makoto(c) {
    const o = c.o, mem = c.mem, st = L().personState('D', o, mem);
    if (!st) return [];
    switch (st.key) {
      case 'happy': return [
        ['bg', 'cafe2026', { people: ['F', 'K'] }], ['amb', 'cafe2026'],
        N('カウンターの一番端の席に、あきさんがいた。'),
        S('あき', 'あ、薪瀬くん。おかえり'),
        N('父の真似だ。この店では、みんながそう言う。'),
        S('あき', 'りょうたの次の個展、額、また徹夜で作ってるの。今度、手伝ってくれる？'),
        ...makotoCause(o),
        N('指に、絆創膏が2枚。'),
        T('この人に「おかえり」と言われる日が来るとは、思っていなかった。'),
      ];
      case 'estranged': return [
        ['bg', 'frame_shop'], ['amb', 'street'],
        N('あきさんは、駅裏の額縁店で働いている。'),
        ...makotoCause(o),
        N('りょうたとは、正月に顔を合わせるくらいらしい。'),
        N('ガラス越しに、彼女が額を組んでいるのが見えた。壁際に、使われなかった額が12枚、立てかけてある。'),
        T('春の2週間のために作られた額だ。'),
      ];
      case 'rdead': return [
        ['bg', 'frame_shop'], ['amb', 'street'],
        N('あきさんは、駅裏の額縁店で、今も働いている。'),
        ...makotoCause(o),
        ...(o.RvisibleAt1801 && !o.Kfled ? [
          N('店の奥の壁に、一枚だけ、写真が掛かっている。'),
          N('雨の夜。街灯の下に立つ、傘の女。窓ガラス越しに撮られている。'),
          T('……りょうたの、最後の一枚だ。'),
          ['learn', 'K_lastFrame'],
          T('あいつは、窓の外にいる姉に気づいていた。気づいたうえで、自分で入ってくるのを待っていた。'),
        ] : [N('りょうたのカメラは、店の奥の棚に置かれたままだという。中のフィルムは、まだ現像していない。')]),
        N('毎年12月5日、18時1分。彼女は街灯の下に花を置いて、俺が来る前に帰る。'),
      ];
      case 'rdead_gave': return [
        ['bg', 'frame_shop'], ['amb', 'street'],
        N('あきさんは、駅裏の額縁店で働いている。'),
        N('あの日、店の中で、りょうたに封筒を渡せたのだという。りょうたはそれを読んで、笑って——それから、父を助けに戻った。'),
        N('翌年の春、彼女は一人で、ギャラリーの壁にりょうたの写真を掛けた。額は全部、彼女が切った。'),
      ];
      case 'dead_search': return [
        ['bg', 'lamp_lot', { flowers: 'frame' }], ['amb', 'rain2026'],
        N('あきさんは、10年前の今日、店の中で亡くなった。'),
        N('誰もいない、灯りだけが点いた店の中で。弟を探して。'),
        N('街灯の根元に、彼女の傘と鞄が残されていた。鞄の中に、白い封筒。'),
        ...X(o.happy.C, N('その封筒から、りょうたの写真家としての人生が始まった。')),
      ];
      case 'dead_misled': return [
        ['bg', 'lamp_lot', { flowers: 'frame' }], ['amb', 'rain2026'],
        N('あきさんは、10年前の今日、誰もいない店の中で見つかった。'),
        T('「りょうたは、中にいます」——俺が、そう言ったからだ。'),
        N('白い封筒は、彼女と一緒に燃えた。'),
      ];
    }
    return [];
  }

  const VIG = { A: father, B: misaki, C: ren, D: makoto };
  TS.vignette = (id, c) => VIG[id](c);

  /* ---------- result: the present after a call ---------- */
  const NAME = { A: 'ひでかず', B: 'みなみ', C: 'りょうた', D: 'あき' };
  function firstBg(beats) { const b = beats.find(x => x && x[0] === 'bg'); return b ? { plate: b[1], opts: b[2] || {} } : { plate: 'black', opts: {} }; }
  function lampPlate(o, mem) { const open = L().personState('A', o, mem).key === 'open'; return { plate: open ? 'lamp_cafe' : 'lamp_lot', opts: { flowers: flowerKind(o, mem) } }; }
  TS.lampPlate = lampPlate;

  TS.result = function (c) {
    // The past lets go; the ten years run again; the same street lamp, the same minute.
    const out = [['callui', 'off'], ['fx', 'shift'], ['grade', 'present'], ['years', 2016, 2026, { fast: true, sub: '12月5日' }], ['cine', true], ['amb', 'rain2026']];
    out.push(['super', '2026年12月5日　18時42分', '街灯の下']);
    const hb = TS.hubLine(c.prev, c.memBefore), ha = TS.hubLine(c.o, c.mem);
    if (hb !== ha) out.push(['compare', { label: '街灯の下', before: { ...lampPlate(c.prev, c.memBefore), text: hb }, after: { ...lampPlate(c.o, c.mem), text: ha } }]);
    out.push(...lampScene(c));
    const ids = c.mem.unlocked ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C'];
    const changed = ids.filter(id => sig(id, c.o, c.mem) !== sig(id, c.prev, c.memBefore));
    const show = id => {
      const pb = TS.nowLine(id, c.prev, c.memBefore), pa = TS.nowLine(id, c.o, c.mem);
      const vig = VIG[id](c);
      if (pb && pa && pb.text !== pa.text) {
        let before;
        try { before = firstBg(VIG[id]({ ...c, o: c.prev, mem: c.memBefore })); } catch (e) { before = { plate: 'black', opts: {} }; }
        return [['compare', { label: NAME[id], before: { ...before, text: pb.text }, after: { ...firstBg(vig), text: pa.text } }], ...vig];
      }
      return [['fx', 'cut'], ['super', NAME[id], pa ? pa.text : ''], ...vig];
    };
    if (!changed.length) {
      out.push(N('……何も、変わっていなかった。'));
      out.push(T('言葉を変えても、届き方が同じなら、同じ10年がここにある。'));
      out.push(...show(c.called));
    } else {
      // The person called first (even if unchanged), then the others in the order of the evening.
      const ordered = [c.called, ...changed.filter(x => x !== c.called)];
      if (!changed.includes(c.called)) out.push(T('……電話の相手は、変わらなかった。変わったのは、ほかの誰かだ。'));
      for (const id of ordered) out.push(...show(id));
    }
    if (c.noClose) return out;
    const memoNew = c.lastMemo && c.lastMemo !== c.prevLastMemo;
    out.push(['fx', 'cut'], ['bg', lampPlate(c.o, c.mem).plate, lampPlate(c.o, c.mem).opts], ['amb', 'rain2026']);
    out.push(N('街灯の下に戻ると、古い携帯が、まだ温かかった。'));
    if (memoNew) out.push(T('メモ帳に、見覚えのない書き込みが増えている。10年前の俺が、あの夜に書いたものだ。'));
    return out;
  };

  /* ---------- the first time all three are well: a few ordinary scenes, then the truth ---------- */
  TS.reveal = function (c) {
    return [
      ['fx', 'cut'], ['cine', true],
      ['bg', 'cafe2026', { people: ['F', 'M', 'R'] }], ['amb', 'cafe2026'], ['super', 'その夜', '喫茶めぐり'], ['cam', 'right', 22000],
      N('父の店で、夕飯を食べた。'),
      N('カウンターの中に父。隣にみなみ。りょうたは少し遅れて来て、扉を開けるなり「ただいま」と言った。'),
      S('ひでかず', 'おう、おかえり'),
      N('カレーは、母さんのやり方で作ってあった。'),
      S('みなみ', 'とおる、さっきから全然しゃべらないね'),
      S('とおる', '……うまいな、と思って'),
      S('りょうた', '10年前から同じ味だろ、それ'),
      N('みんなが笑った。俺も、笑った。'),
      T('10年前に失ったものが、全部ここにある。'),
      ['fx', 'cut'],
      ['bg', 'lamp_cafe', { flowers: 'unknown' }], ['amb', 'rain2026_light'],
      N('店を出ると、雨は小降りになっていた。'),
      N('父が、扉の前まで見送りに出てきた。'),
      S('ひでかず', 'また来いよ。……いや、明日も来るんだったな'),
      S('とおる', '……うん'),
      T('もう、戻らなくていい。そう思った。'),
      N('街灯の根元の、白い花が目に入った。'),
      T('……誰のための花だろう。'),
      ['fx', 'cut'],
      ['bg', 'gallery'], ['amb', 'gallery'], ['super', '19時30分', '駅裏のギャラリー'], ['cam', 'left', 20000],
      N('りょうたの個展の、初日だった。'),
      N('白い壁に、夜の街灯の写真が並んでいる。どれも雨で、どれも、街灯の下には誰もいない。'),
      N('最後の一枚だけが、駅の改札だった。10年前の、俺の顔。'),
      S('りょうた', '……なあ'),
      S('りょうた', '姉ちゃんにも、見せたかったな'),
      S('とおる', 'あきさんに？　……呼べばいいだろ。毎年、街灯に花を置いてる暇があるなら'),
      N('りょうたが、俺を見た。'),
      N('ひどい冗談を聞いたときの顔だった。'),
      S('りょうた', '……何言ってんだ、お前'),
      ['cam', 'push', 2600],
      S('りょうた', 'あの日、死んだだろ'),
      ['fx', 'silence'], ['cam', 'still'],
      S('りょうた', '店の前で。……俺を探して'),
      N('……'),
      S('りょうた', '姉ちゃん、6時ちょっと過ぎから、ずっと街灯の下にいたんだって。向かいの八百屋のおじさんが見てた'),
      S('りょうた', '遅れるって、メール来てたんだよ。もう着いてたのに'),
      S('りょうた', '店の灯りがついてたから、俺が中にいると思ったんだ。……おじさんが、お前のために点けてった灯りだよ'),
      T('帰ってくるやつがいるんだからな。灯りは点けとく。'),
      S('りょうた', '6時5分に、姉ちゃんから電話があった。……お前と話してたから、あとでかけ直そうと思って'),
      S('りょうた', 'あとで、なんて、なかった'),
      N('りょうたは、壁の写真を見ていた。街灯の下の、誰もいない場所を。'),
      S('りょうた', '傘と鞄が、街灯の下に残ってたんだ。中に、封筒が入ってた'),
      S('りょうた', 'このギャラリーの人に、俺の写真を勝手に見せに行ってたんだって。春に2週間、壁を貸すって。……額まで、自分で切って作ってた'),
      S('りょうた', 'それが、俺の最初の個展だよ'),
      ['learn', 'K_gallery', 'K_frames', 'K_lamp', 'K_lateLie'],
      ['fx', 'cut'],
      ['bg', 'room_night'], ['amb', 'room'], ['super', 'その夜', '部屋'],
      N('引き出しの奥に、古い携帯があった。この世界の俺も、捨てられなかったらしい。'),
      N('2016年12月5日の、通話記録。'),
      ['phonelog'],
      N('18時5分。不在着信。'),
      N('知らない番号だった。……10年前の俺は、りょうたと話していて、出なかった。'),
      ['memo', '23:58', '18時5分、知らない番号から着信があった。りょうたと話していたから、出なかった。……りょうたの姉さんだったと、さっき聞いた。'],
      T('この世界の俺は、10年間、これを抱えて生きてきたのだ。'),
      T('俺が救ったと思っていた世界で、あの人だけが、誰にも気づかれずに死んでいた。'),
      T('俺は、あの人のことを、一度も考えなかった。'),
      ['learn', 'K_number', 'K_missed'],
      ['fx', 'cut'],
      ['bg', 'lamp_cafe', { flowers: 'frame' }], ['amb', 'lamp_hum'], ['cam', 'push', 14000, '88% 70%'],
      N('街灯の下。'),
      N('18時1分。彼女が、ここに着いた時刻。'),
      N('この番号に、かけることができる。'),
      ['unlock'],
    ];
  };

  /* ---------- one-line descriptors used in the summary and the hub ---------- */
  TS.nowLine = function (id, o, mem) {
    const st = L().personState(id, o, mem);
    if (!st) return null;
    const extra = {
      A: { open: o.ledger === 'saved' ? '店に立っている。帳簿は手元に' : '店に立っている', closed: '店を閉めた。もう料理はしない', injured: '両手に火傷の痕。「すまん」が口癖', dead_alone: '10年前に亡くなった', dead_with_R: '10年前に、りょうたと一緒に亡くなった' },
      B: { together: '隣にいる', heard_grief: 'ときどき会う。恋人ではない', hurt: '連絡が取れない', letgo: 'あの日、静かに別れた', parted: '駅で別れた', ring: '指輪を返された' },
      C: { happy_full: '写真を撮っている。額は姉の手作り', happy_posthumous: '写真家になった', free_estranged: '写真館で働いている。姉とは疎遠', unfree: '写真をやめた', unfree_kdead: '写真をやめた', unfree_reconciled: '週末だけ写真を撮る', dead_rescue: '10年前に亡くなった', dead_both: '10年前に亡くなった' },
      D: { happy: 'りょうたの額を作っている', estranged: '額縁店で働いている。弟とは疎遠', rdead: '額縁店で働いている', rdead_gave: '弟の写真を一人で飾った', dead_search: '10年前に亡くなった', dead_misled: '10年前に亡くなった' },
    };
    return { text: extra[id][st.key] || st.phrase, mark: st.mark, alive: st.alive, key: st.key };
  };

  /* The header line of the lamp (hub) */
  TS.hubLine = function (o, mem) {
    const open = L().personState('A', o, mem).key === 'open';
    const fk = flowerKind(o, mem);
    let s = open ? '街灯の向こうに、店の灯り。' : '街灯の向こうは、駐車場。';
    s += ({ none: '根元には何もない。', white: '根元に白い花。', coffee: '根元に花と缶コーヒー。', two: '根元に花束が二つ。', unknown: '根元に、誰のためかわからない花。', frame: '根元に、花と小さな額。' })[fk];
    return s;
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
