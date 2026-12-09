(function () {
  'use strict';
  // Written from the games' current instructions and source, not inferred from their names.
  const rows = {
    "crane-master": [["ボタン1を長押しして横へ、ボタン2を長押しして奥へ移動し、離して位置を決めます。","景品の中心を狙い、奥行きも確認しましょう。"],["Hold button 1 to move across, then hold button 2 to move into the depth. Release to set each position.","Aim for the centre of a prize and check its depth."],["长按按钮1横向移动，再长按按钮2调整纵深，松开确定位置。","瞄准奖品中心，并确认前后位置。"],["Mantén pulsado el botón 1 para mover en horizontal y el 2 para mover en profundidad. Suelta para fijar cada posición.","Apunta al centro del premio y comprueba la profundidad."]],
    "todofuken-battle": [["本拠地の都道府県を選び、隣接する県に攻め込み領土を広げます。","徴兵と奥義を使い、24ターン後に最も多くの領土を持つことを目指します。"],["Choose a home prefecture and attack adjacent prefectures to expand your territory.","Recruit troops and use special abilities to hold the most territory after 24 turns."],["选择本据地都道府县，进攻相邻地区以扩大领土。","使用征兵和特殊技能，争取在24回合结束时拥有最多领土。"],["Elige una prefectura inicial y ataca las vecinas para ampliar tu territorio.","Recluta tropas y usa habilidades especiales para tener más territorio tras 24 turnos."]],
    "chaos-evolution": [["スライダーや盤面タップで発射位置を決め、玉を発射します。","連鎖中の禁断のボタンは1回だけ。3発の合計スコアに挑戦します。"],["Set the launch position with the slider or by tapping the board, then launch a ball.","Use the forbidden button once during a chain and aim for a high total over three shots."],["用滑块或点击盘面设定发射位置，再发射弹珠。","连锁中禁忌按钮只能使用一次，挑战三次发射的总分。"],["Fija la posición con el deslizador o tocando el tablero y lanza la bola.","Usa una vez el botón prohibido durante una cadena y busca la mejor puntuación en tres tiros."]],

    'sugakudoka': [['分野・年度・検査・問題数を選び、過去問をもとにした4択を解く。公式問題PDF・正答表にもアクセスできます。','75問の短縮問題。正解なら自動で次へ、誤答は途中式を読み、最後に間違いを復習。'],['Choose a topic, year, exam and question count to answer quick math questions or view official PDFs.','75 shortened exercises with automatic progression, step-by-step explanations and error review.'],['选择领域、年份、考试及题量，作答四选一真题练习或查看官方PDF。','75道速答题，答错后查看解题步骤并复习。'],['Elige tema, año, convocatoria y cantidad para ejercicios de opción múltiple y PDF oficiales.','75 ejercicios breves, soluciones paso a paso y repaso de errores.']],
    'rikadoka': [['分野・年度・検査・問題数を選ぶ。過去問を短くした2択または公式PDFの原本で解答。','60問の2択、205問の原本モード。間違いを優先し連鎖とDPで高得点を狙う。'],['Choose topic, year, exam and question count; solve quick drills or official PDF items.','60 quick drills and 205 original exam items, with mistake review and combos.'],['选择领域、年份、考试类型和题量，回答速答题或查看官方PDF。','速答60题、原题205题，复习错误并积累连击。'],['Elige tema, año, examen y cantidad, con preguntas breves o PDF oficial.','60 ejercicios rápidos y 205 preguntas originales, con repaso y combos.']],
    'rekidoka': [['分野・年度・検査・問題数を選ぶ。短い2択または原本の番号で解答。','苦手を優先出題し、連鎖とDPで高得点を狙う。'],['Choose subject, year, exam and question count. Answer quick drills or original exam questions.','Mistakes are prioritized. Build combos and DP.'],['选择科目、年份、考试和题量。','优先复习错题，累积连击。'],['Elige tema, año, examen y cantidad.','Prioriza errores y acumula combos.']],
    'eigodoka': [['落ちる単語を左右に動かし、ルールに合う単語の横か上に落とすと爆破。','類義語・反義語・韻・同音異義語・語頭音・カテゴリー・聞き取りの7種類。'],['Move a falling word and drop it next to a matching word.','Seven modes: synonyms, antonyms, rhymes, homophones, initial sounds, categories and listening.'],['移动下落单词，与符合规则的词相连。','七种模式：同义、反义、押韵、同音、首音、分类、听力。'],['Mueve una palabra y conéctala con otra según la regla.','Siete modos de significado y pronunciación.']],
    'ipa-quiz': [["練習する音を選び、英単語の音声を聞いて、下線部分の発音記号を2択で答えます。","発音記号図鑑で唇・舌の動きを確認できます。英国英語の学習用表記を使用し、間違えた問題だけ復習できます。"],["Choose a sound pair, listen to a word and select the correct IPA symbol for the underlined part.","Study lip and tongue diagrams and review mistakes. Uses traditional British English IPA notation."],["选择一组音标，听单词，从两个选项中选出下划线部分的发音。","学习唇舌示意图并复习错题。采用传统英式英语音标。"],["Elige un par de sonidos, escucha la palabra y selecciona el símbolo AFI de la parte subrayada.","Estudia los diagramas de labios y lengua y repasa errores. Usa la notación tradicional británica."]],
    'starfall': [
      ['画面を左右にドラッグして宇宙船を動かすと、自動で弾を発射します。PCでは左右キーまたはA・Dキーで操作できます。', '敵を倒してコンボをつなぎ、3WAY・RAPID・シールド回復を集めましょう。4ウェーブごとにボスが登場。Pキーかボタンで一時停止できます。'],
      ['Drag left or right to move your spaceship; shots fire automatically. On a computer, use arrow keys or A/D.', 'Chain enemy defeats and collect spread shot, rapid fire and shield recovery. A boss appears every four waves; press P to pause.'],
      ['左右拖动飞船即可自动开火，电脑可使用方向键或A/D键。', '连续击落敌人获取连击分数，收集散射、连发和护盾恢复道具。每四波出现首领，按P可暂停。'],
      ['Arrastra a izquierda o derecha para mover la nave: dispara automáticamente. En PC usa las flechas o A/D.', 'Encadena derribos y recoge disparo triple, fuego rápido y escudos. Aparece un jefe cada cuatro oleadas; pulsa P para pausar.']
    ],
    "nagano-yamanashi": [["問題を見て長野県か山梨県かを選びます。難易度と10・20・30問のコースを選択。","全60問。読み仮名、解説、連続正解ボーナス、間違いの復習があります。"],["Choose the prefecture and select difficulty plus 10, 20 or 30 questions.","Includes 60 questions with readings, explanations, combo points and mistake review."],["选择所属县、难度及10、20或30题。","60题附读音、解析、连击奖励和错题复习。"],["Elige la prefectura, dificultad y 10, 20 o 30 preguntas.","Incluye 60 preguntas con lecturas, explicaciones, rachas y repaso de errores."]],
    "shimane-tottori": [["問題を見て島根県か鳥取県かを選びます。難易度と10・20・30問のコースを選択。","全60問。読み仮名、解説、連続正解ボーナス、間違いの復習があります。"],["Choose the prefecture and select difficulty plus 10, 20 or 30 questions.","Includes 60 questions with readings, explanations, combo points and mistake review."],["选择所属县、难度及10、20或30题。","60题附读音、解析、连击奖励和错题复习。"],["Elige la prefectura, dificultad y 10, 20 o 30 preguntas.","Incluye 60 preguntas con lecturas, explicaciones, rachas y repaso de errores."]],
    'tochigi-gunma': [
      ['栃木県か群馬県かを二択で回答します。難易度と10・20・30問のコースを選んで開始。', '世界遺産・温泉・食べ物・観光名所など全92ネタ。正解後に解説が表示されます。タイマーと音は設定で切り替えられ、最後に間違えた問題を復習できます。'],
      ['Choose Tochigi or Gunma for each of 92 landmarks, foods, hot springs and historical topics. Select difficulty and a 10, 20 or 30 question round.', 'Read a short fact after each answer and review your mistakes at the end. The game itself is in Japanese.'],
      ['在栃木县和群马县之间二选一，共有92道地标、美食、温泉及历史题。可选择难度和10、20或30题模式。', '答题后可阅读知识解析，最后复习错题。游戏界面为日语。'],
      ['Elige Tochigi o Gunma en 92 preguntas sobre lugares, comida, aguas termales e historia. Selecciona dificultad y rondas de 10, 20 o 30.', 'Lee un dato después de cada respuesta y repasa los fallos al terminar. El juego está en japonés.']
    ],
    'hoshibaku': [
      ['長押しで星を吸い込み、離すと口の中の点数が確定します。爆弾が口に入る直前の0.46秒で離すと3倍。30秒で高得点を目指しましょう。', '一度に3個吸うごとに倍率アップ。ギリ飲みを3回決めると、5秒間は爆弾も食べられます。結果の対戦コードで友だちと同じ航路に挑戦できます。'],
      ['Hold to collect stars and release to bank your points. Release within 0.46 seconds before a bomb reaches the mouth for triple points.', 'Every three stars raise the multiplier. Land three close releases to eat bombs during a five-second fever. Share the result code for the same course. The game controls are in Japanese.'],
      ['长按吞星，松手结算口中的分数。在炸弹到达前0.46秒内松手可获得三倍分数。', '每吞三颗星倍率上升。成功三次极限松手后有五秒狂热时间，可以吞炸弹。用结果代码挑战同一航线。游戏界面为日语。'],
      ['Mantén pulsado para recoger estrellas y suelta para guardar puntos. Si sueltas en los 0,46 segundos anteriores a la bomba, triplicas la puntuación.', 'Cada tres estrellas sube el multiplicador. Tres aciertos activan cinco segundos para comer bombas. Comparte el código del resultado para jugar la misma ruta. Los controles están en japonés.']
    ],
    'giridoka': [
      ['タイトル画面で「初級」か「ノーマル」を選びます。画面を長押しすると敵が近づき、離すと爆破。敵が近いほど高倍率になり、最大30倍です。', 'ギリギリを狙いすぎると敵と接触して終了します。早く離しすぎても度胸ゲージが減るので、距離を見ながら爆破しましょう。PCではスペースキーでも操作できます。'],
      ['Choose Beginner or Normal. Hold the screen to draw enemies in, then release to explode them. Closer enemies earn a higher multiplier, up to 30×.', 'Wait too long and a collision ends the run. Release too early too often and your nerve gauge drains. On a computer, you can hold and release the space bar.'],
      ['在标题画面选择初级或普通模式。长按屏幕吸引敌人靠近，松手引爆。敌人越近，得分倍率越高，最高30倍。', '等太久会被敌人撞到而结束；总是太早松手则会耗尽勇气槽。电脑上也可以长按和松开空格键操作。'],
      ['Elige el modo Principiante o Normal. Mantén pulsado para atraer enemigos y suelta para hacerlos estallar. Cuanto más cerca estén, mayor será el multiplicador, hasta ×30.', 'Si esperas demasiado, una colisión termina la partida. Si sueltas demasiado pronto repetidamente, se agota el medidor de valor. En ordenador puedes usar la barra espaciadora.']
    ],
    'mirai-town': [
      ['街の大きな画面で車や人が動くのを見ながら遊びます。初めに1200コイン、毎月300コインを受け取り、おかし屋さんやいろいろ会社セットに投資すると建物が成長します。300コインまとめて投資もできます。', '街の光る「＋」をタップして土地を選び、毎月もらえる建設チケットで公園・家・図書館・パン屋を建てられます。🎥はカメラツアー、＋と−は拡大縮小。投資額はニュースで増減し、クイズもあります。実際のお金は使いません。'],
      ['Start with 1,200 coins and receive 300 more each month. Choose between savings, candy-shop shares and a diversified set of companies, then play through a year.', 'Monthly news changes prices. Try the quizzes in months 4, 8 and 12, and notice that investing can lose value as well as gain it. No real money is involved.'],
      ['从1200金币开始，每月再获得300金币。选择储蓄、糖果店股票或多家公司组合，体验12个月的小镇变化。', '每月的新闻会让价格上涨或下跌。第4、8、12个月有小测验。留意投资可能亏损，也思考分散投资的意义。本游戏不使用真钱。'],
      ['Comienza con 1200 monedas y recibe 300 cada mes. Elige entre ahorros, acciones de una tienda de dulces o una cesta de empresas y juega doce meses.', 'Las noticias mensuales hacen subir o bajar los precios. Responde preguntas en los meses 4, 8 y 12 y aprende que una inversión también puede perder valor. No se usa dinero real.']
    ],
    WaterSortPuzzle: [
      ['移したい瓶、移し先の瓶の順にタップします。一番上で連続している同じ色の水を、空の瓶か同じ色の上へ注ぎ、瓶ごとに一色にそろえます。', '空き瓶は水を一時的に逃がす場所です。目先の色だけをまとめず、次に動かせる場所を残してみましょう。困ったらゲーム内の遊び方を確認できます。'],
      ['Tap a source bottle, then a destination. The matching layers at the top pour into an empty bottle or onto the same color. Sort each bottle into one color.', 'Keep room to move. An empty bottle can hold water temporarily while you uncover another color. Open the in-game help if you need the full rules.'],
      ['先点击要倒出的瓶子，再点击目标瓶子。顶部连续同色的水只能倒入空瓶或相同颜色上方，目标是让每瓶只剩一种颜色。', '空瓶是临时腾挪的空间。不要只顾眼前凑色，也要为下一步留下位置。遇到困难时可查看游戏内的玩法说明。'],
      ['Toca el frasco de origen y después el de destino. Las capas superiores del mismo color pasan a un frasco vacío o sobre ese color. Agrupa un solo color por frasco.', 'Conserva espacio para mover el agua. Un frasco vacío sirve de apoyo mientras descubres otros colores. Consulta la ayuda del juego para ver las reglas completas.']
    ],
    'todofuken-draft': [
      ['ひとりならCPU戦、みんななら1台を交代で使うモードを選びます。人数と指名数を決め、県カードを指名したら、作戦会議で並び順を決めて対戦します。', '総合値だけでなく、今回勝負する能力を見て選ぶと作戦が変わります。県の能力値はゲーム用の設定で、実際の統計や住民の能力を表す数値ではありません。'],
      ['Choose a CPU match or pass one device around a group. Set the player and draft counts, pick prefecture cards, then arrange your team in the strategy phase before battling.', 'Choose for the attributes used in the match, rather than just the total score. Card attributes are fictional game settings, not official statistics or ratings of residents.'],
      ['可以选择对战电脑，或多人轮流使用同一台设备。设定人数和选秀数量，挑选都道府县卡牌，再在作战阶段安排出场顺序。', '选牌时注意本场比拼的能力，不要只看总分。卡牌能力是游戏设定，并非真实统计，也不是对当地居民的评价。'],
      ['Elige jugar contra la CPU o pasar un dispositivo entre varias personas. Configura los participantes y las selecciones, elige prefecturas y ordena el equipo antes de competir.', 'Mira los atributos que se comparan en la partida. Los valores de las cartas son ajustes del juego, no estadísticas oficiales ni evaluaciones de sus habitantes.']
    ],
    'rin-harbor': [
      ['同じ種類・同じレベルのアイテムを合成し、注文に必要な品をつくって納品します。アイテムを1回タップすると名前とレベルを確認できます。', '注文の絵を押すと、必要な屋台と合成の順番がわかります。盤面が狭くなったら倉庫も活用しましょう。記録を残したいときはゲーム内のバックアップを確認してください。'],
      ['Merge two items of the same type and level, then deliver the items requested by orders. Tap an item once to check its name and level.', 'Tap an order picture to see the producer and merge sequence. Use the warehouse when the board gets crowded. Check the game’s backup feature to keep a copy of your progress.'],
      ['合成同种类、同等级的物品，制作订单所需的成品并交付。点击一次物品即可查看名称和等级。', '点击订单图片可查看生产摊位和合成顺序。棋盘拥挤时可以使用仓库；想保留进度副本时，请查看游戏内的备份功能。'],
      ['Combina dos objetos del mismo tipo y nivel para preparar y entregar pedidos. Toca un objeto una vez para ver su nombre y nivel.', 'Toca la imagen de un pedido para consultar el puesto y la secuencia de combinación. Usa el almacén si falta espacio y revisa la función de copia de seguridad para conservar tu progreso.']
    ],
    'word-wolf2': [
      ['参加者とウルフの人数を設定し、1台を回して自分のお題だけを確認します。お題そのものを言わずに話し合い、違うお題を持っていそうな人へ投票します。', '最初は広い特徴から話すと、お題がすぐにばれず会話が続きます。大逆転モードを使うと、追放後にウルフが市民のお題を当てるチャンスがあります。'],
      ['Set the players and wolves, then pass one device around so each person sees only their own word. Discuss without saying the word itself, then vote for someone who seems to have a different word.', 'Start with broad clues to keep the discussion going. With reversal mode enabled, an expelled wolf gets a chance to guess the citizens’ word. The topic words remain Japanese.'],
      ['设置玩家和狼的人数，轮流使用同一台设备，只查看自己的词语。不直接说出词语，通过讨论找出拿到不同词语的人并投票。', '先聊宽泛特征，可以避免过早泄露词语。开启逆转模式后，被放逐的狼还有机会猜出市民的词语。题目词语仍为日语。'],
      ['Configura los jugadores y lobos y pasa el dispositivo para que cada persona vea solo su palabra. Conversad sin decir la palabra y votad por quien parezca tener una distinta.', 'Empieza con pistas generales. Si activas el modo de remontada, el lobo expulsado puede intentar adivinar la palabra de los demás. Las palabras del juego siguen en japonés.']
    ],
    'Chroma-sort': [
      ['画面に並ぶ色を見比べ、ゲーム内の案内に沿って移動先を選び、色を整理します。最初は取り組みやすい難易度で、動かせる場所を確かめながら進めましょう。', '色の数や並びを一度に覚えようとせず、まず一色の行き先に注目してみましょう。途中で動かせなくなったら、別の動かし方を考えるのもパズルの楽しみです。'],
      ['Compare the colors on the board and follow the in-game prompts to select moves and sort them. Start with a manageable difficulty and check which destinations are available.', 'Focus on where one color should go before trying to track the whole board. When a move blocks your options, consider a different route.'],
      ['观察棋盘上的颜色，按照游戏内提示选择移动位置并整理颜色。建议先从容易的难度开始，确认哪些位置可以移动。', '不必一次记住全部排列，先想清一种颜色该去哪里。某一步限制了后续选择时，可以尝试另一条思路。'],
      ['Compara los colores y sigue las indicaciones del juego para elegir movimientos y ordenarlos. Empieza con una dificultad asequible y comprueba los destinos disponibles.', 'Céntrate primero en el destino de un color. Si un movimiento te deja sin opciones, busca otra secuencia.']
    ],
    yakitori: [
      ['串をタップしてから移動先の焼き台をタップし、空き場所へ移します。同じ焼き台に同じ串を3本そろえると、焼き上がってお客さんの注文に届きます。', '焼き台が空くと、手前の左皿の串から補充されます。右皿の串と客席の次の注文も見ておきましょう。待たせすぎて3人を怒らせると閉店です。困ったときは回数制限つきの補助を使えます。'],
      ['Tap a skewer, then a grill with space. Match three identical skewers on one grill to cook them and serve customers’ orders.', 'Check the next skewers and upcoming orders before moving. The shop closes if three customers lose patience. Limited-use helpers can get you out of a tight spot.'],
      ['先点击烤串，再点击有空位的烤架。让同一烤架上出现三根相同烤串，即可烤熟并送给点单的客人。', '烤架一空就会从前面的左盘补串。右盘装的是再下一批，也要留意客席下方的下一单。三位客人因等待过久而生气就会关店；遇到困难时可使用次数有限的辅助功能。'],
      ['Toca una brocheta y después una parrilla con espacio. Reúne tres iguales en la misma parrilla para cocinarlas y servir los pedidos.', 'Mira las siguientes brochetas y los próximos pedidos. El local cierra si tres clientes pierden la paciencia. Las ayudas tienen usos limitados.']
    ],
    'ryouri-shokudo': [
      ['お客さんの注文を見て「つくる！」を押し、材料えらび・切る・焼く・まぜる・かけるの工程を順に進めます。工程ごとの出来ばえで星1〜3つが決まり、売上とチップがもらえます。', '焼く工程はメーターがみどりの範囲で火をとめ、かける工程はみどりの範囲でボタンをはなします。待たせすぎるとチップが出ないので、売上で包丁・フライパン・看板をそろえると楽になります。'],
      ['Check the order, press Cook, then work through each step: pick ingredients, chop, heat, mix and pour. How well you do each step decides 1–3 stars, plus your sales and tips.', 'Turn off the heat when the meter is in the green, and release the pour button in the green. Customers who wait too long leave no tip, so spend your sales on a knife, pan and sign upgrade.'],
      ['查看客人的点单后按“开始做”，依次完成选材、切、加热、搅拌、淋酱等步骤。每一步的完成度决定1～3颗星，并获得营业额和小费。', '加热时在指针进入绿色区域时关火，淋酱时在绿色区域松开按钮。让客人等太久就没有小费，可以用营业额升级菜刀、平底锅和招牌。'],
      ['Mira el pedido, pulsa «A cocinar» y completa cada paso: elegir ingredientes, cortar, cocinar, mezclar y verter. Cada paso decide de 1 a 3 estrellas, además de las ventas y propinas.', 'Apaga el fuego cuando el medidor esté en verde y suelta el botón de verter en verde. Si el cliente espera demasiado no deja propina; usa tus ventas para mejorar cuchillo, sartén y letrero.']
    ],
    'atama-oshiri': [
      ['指定された最初と最後の文字を使う日本語を考えます。ひとりモードは60秒でたくさん答える遊び、みんなモードはお題を見て口で答える早い者勝ちです。', '身近な食べ物や動物など、種類をひとつ決めると言葉が浮かびやすくなります。慣れてきたら文字数しばりにも挑戦できます。'],
      ['Think of a Japanese word with the specified first and last characters. Solo mode gives you 60 seconds; group mode is a spoken race to answer the prompt.', 'Try a familiar category such as food or animals to find words. Once you are comfortable, try the word-length restriction. The word task uses Japanese.'],
      ['想出以指定文字开头和结尾的日语词语。单人模式限时60秒，多人模式则看题目口头抢答。', '先从食物或动物等熟悉类别联想，更容易想出词语。熟悉后可以挑战限定字数。词语题目使用日语。'],
      ['Piensa en una palabra japonesa con el primer y último carácter indicados. El modo individual dura 60 segundos; en grupo se responde en voz alta lo antes posible.', 'Piensa en categorías conocidas, como comida o animales. Después prueba la restricción de longitud. La actividad de palabras utiliza japonés.']
    ],
    'nihon-meguri-47': [
      ['県庁所在地・名所・ご当地グルメなどからジャンルを選び、4つの選択肢から答えます。1回10問で、時間を気にせず解説を読みながら進められます。', 'ふりがなを切り替えられるので、漢字が難しいときにも試せます。間違えた問題は復習し、答えだけでなく解説の地名や特徴も振り返ってみましょう。'],
      ['Choose a topic such as prefectural capitals, landmarks or local food, then answer multiple-choice questions. A round has ten questions with no time limit.', 'Use the furigana option to help read kanji. Review missed questions and the explanations, rather than memorizing only the correct choice. Questions remain Japanese.'],
      ['选择县厅所在地、名胜或当地美食等主题，再从四个选项中作答。每轮十题，没有时间限制，可以边读解析边思考。', '汉字难读时可切换注音。复习错题时，也请回顾解析中的地名和特点，而不只是记住选项。题目仍为日语。'],
      ['Elige capitales, lugares de interés o gastronomía local y responde entre cuatro opciones. Cada ronda tiene diez preguntas y no hay límite de tiempo.', 'Activa el furigana si necesitas ayuda con los kanji. Repasa las explicaciones de los errores, no solo la opción correcta. Las preguntas siguen en japonés.']
    ],
    jintori: [
      ['画面のお題と順位を手がかりに、日本地図で該当すると思う都道府県を選びます。問題が進むたびに、お題と地図の両方を確認しましょう。', '不正解で選んだ県も、次の問題以降に再び選べます。ランキングはゲーム内の条件や出典とあわせて読み、最新の公的順位と同じだと決めつけないでください。'],
      ['Read the topic and ranking clue, then select the matching prefecture on the map of Japan. Check both the new clue and the map as each question appears.', 'A prefecture chosen incorrectly can be selected again on later questions. Read rankings with their in-game conditions and sources; do not assume they are current official rankings.'],
      ['根据题目的主题和排名提示，在日本地图上选择你认为符合条件的都道府县。每次出新题时，都要重新查看提示和地图。', '答错时选过的县在后续题目中仍可再选。请结合游戏内的条件与来源理解排名，不要直接当作最新官方排名。'],
      ['Lee el tema y la pista de clasificación y selecciona una prefectura en el mapa de Japón. Comprueba la pista y el mapa en cada pregunta.', 'Las prefecturas elegidas incorrectamente pueden volver a seleccionarse más adelante. Interpreta las clasificaciones según sus condiciones y fuentes; no las tomes como datos oficiales actuales.']
    ],
    kotowaza: [
      ['慣用句・ことわざ・故事成語などのモードを選び、10問のクイズに答えます。意味を選ぶ問題だけでなく、場面に合う言葉を考える問題もあります。', '結果を見たら言葉図鑑や復習モードへ。間違えた表現を自分の言葉で説明したり、日常の例文をひとつ考えたりすると、意味を振り返りやすくなります。'],
      ['Choose idioms, proverbs or classical expressions and answer ten questions. Some ask for a meaning; others ask which expression fits a situation.', 'After the results, explore the phrase collection or review mode. Explain a missed phrase in your own words or make an everyday example sentence. The expressions are Japanese.'],
      ['选择惯用语、谚语或典故成语等模式，完成十道题。有些题选择含义，有些题需要判断哪种表达符合场景。', '查看成绩后，可以进入词语图鉴或复习模式。试着用自己的话解释答错的表达，或造一个日常例句。学习内容为日语。'],
      ['Elige modismos, refranes o expresiones clásicas y responde diez preguntas. Algunas preguntan el significado y otras qué expresión encaja en una situación.', 'Tras los resultados, consulta la colección o el repaso. Explica una expresión con tus propias palabras o crea un ejemplo cotidiano. El contenido utiliza japonés.']
    ],
    'nazonazo-kids': [
      ['表示されたなぞなぞを読み、答えを考えて進めます。ひとつの言葉に別の意味がないか、問題の読み方を変えられないかも試してみましょう。', '答えがわかったら、解説で「なぜその答えになるのか」も確認します。家族と遊ぶときは、すぐ正解を教えずにヒントを少しずつ出すと会話が広がります。'],
      ['Read each riddle and think through the answer. Look for another meaning of a word or a different way to read the question.', 'Check why the explanation leads to the answer. When playing with family, offer small hints rather than immediately giving the solution. The riddles use Japanese wordplay.'],
      ['阅读屏幕上的谜语并思考答案。可以试着寻找词语的另一层含义，或换一种方式理解题目。', '答出后也要查看解析，理解为什么是这个答案。家人一起玩时，可以逐步给提示，而不是马上公布答案。谜语包含日语文字游戏。'],
      ['Lee cada acertijo y piensa la respuesta. Busca otro significado de una palabra o una forma distinta de interpretar la pregunta.', 'Consulta la explicación para entender la solución. En familia, da pequeñas pistas antes de revelar la respuesta. Los acertijos incluyen juegos de palabras en japonés.']
    ],
    'react-game': [
      ['スタートしたら合図を待ち、「タップ！」と出たときだけ押します。早押しや別の表示への反応は失敗になるので、速さだけでなく見極めも大切です。', 'フェイントに引っかからずに押せた回の記録を比べてみましょう。端末やブラウザーの遅延にも左右される遊びの記録で、医学的な反応速度の検査ではありません。'],
      ['Start and wait. Press only when the “Tap!” cue appears; pressing early or reacting to a feint is a failure. Recognizing the right signal matters as well as speed.', 'Compare successful attempts without falling for feints. Device and browser delay affect the result. This is a game, not a medical reaction-time assessment.'],
      ['开始后等待信号，只有出现“点击！”的提示时才按。提前按或被假动作骗到都会失败，因此看准信号和速度同样重要。', '可以比较没有被假动作骗到的成功记录。成绩会受到设备和浏览器延迟影响，这只是游戏，不是医学反应速度测试。'],
      ['Empieza y espera. Pulsa solo cuando aparezca la señal de tocar; adelantarte o caer en una distracción supone un fallo. Reconocer la señal también importa.', 'Compara los intentos acertados. La latencia del dispositivo y del navegador afecta al resultado: es un juego, no una evaluación médica de reflejos.']
    ],
    "ketahazure": [["玉を落として数を増やします。", "札が出たら、使いたい札をタップします。"], ["Drop balls to grow your number.", "Tap the card you want when rewards appear."], ["投下小球，增加数字。", "出现奖励时，点击想要的卡牌。"], ["Deja caer bolas para aumentar tu número.", "Cuando aparezcan las recompensas, toca la carta que quieras."]],
    "dopamine-overdrive": [["ガチャを回してユニットを集めます。", "資源がたまったら10連や50連を選べます。"], ["Draw to collect units.", "Save resources for batches of 10 or 50 pulls."], ["抽卡收集角色。", "积累资源后可选择十连或五十连。"], ["Haz tiradas para conseguir unidades.", "Ahorra recursos para hacer 10 o 50 tiradas de una vez."]],
    "neon-cascade": [["同じ色を3つ以上なぞります。", "60秒のスコアに挑戦できます。"], ["Trace at least three tiles of the same color.", "Try beating your score in the 60-second mode."], ["划过至少三个同色方块。", "在60秒模式挑战自己的最高分。"], ["Traza un camino por al menos tres fichas del mismo color.", "Intenta superar tu puntuación en el modo de 60 segundos."]],
    "hitori-shiritori": [["前のことばの最後の文字から始まるカードを選びます。", "手元のカードを見比べながら、ことばをつなぎます。"], ["Choose a card that starts with the last character of the previous word.", "Compare the cards in your hand to keep the chain going."], ["选择以前一个词的最后一个假名开头的卡牌。", "比较手中的卡牌，继续接龙。"], ["Elige una carta que empiece con el último carácter de la palabra anterior.", "Compara tus cartas para continuar la cadena."]]
  };
  const langs = ['ja','en','zh','es'];
  const guides = Object.fromEntries(Object.entries(rows).map(([id, translations]) => [id,
    Object.fromEntries(langs.map((lang, i) => [lang, {steps:translations[i][0], tip:translations[i][1]}]))
  ]));
  if (typeof module !== 'undefined' && module.exports) module.exports = guides;
  if (typeof window !== 'undefined') window.MainichiGuides = guides;
}());
