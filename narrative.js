// Additional events follow the parent in each world. Locales share one tree.
const narratives={
  "defense": {
    "planet": [
      {
        "id": "school",
        "parent": "impact",
        "kind": "effect",
        "ru": ["Два берега", "Школа осталась на одном берегу, дома учеников на другом. С разрушением моста дети из обеих общин перестали ходить на занятия."],
        "en": ["Two banks", "The school is on one bank and the pupils live on the other. When the bridge falls, children from both communities miss class."],
        "zh-Hans": ["一河之隔", "学校在河的一岸，学生住在另一岸。大桥被毁，两个社区的孩子都上不了学。"],
        "ar": ["ضفتان", "المدرسة على ضفة ومنازل التلاميذ على الضفة الأخرى. عندما انهار الجسر، انقطع أطفال الجانبين عن الدراسة."]
      },
      {
        "id": "radio",
        "parent": "analogy",
        "kind": "solution",
        "ru": ["Прямая связь", "Пока идут переговоры, диспетчеры двух городов открывают общую линию для сообщений об авариях."],
        "en": ["A direct line", "While talks continue, dispatchers in the two cities open a shared line for reporting breakdowns."],
        "zh-Hans": ["开通直线", "谈判还在进行，两座城市的调度员先开通了一条共用的故障通报专线。"],
        "ar": ["خط مباشر", "بينما تستمر المفاوضات، تفتح غرفتا الطوارئ في المدينتين خطاً مشتركاً للإبلاغ عن الأعطال."]
      },
      {
        "id": "pump",
        "parent": "radio",
        "kind": "outcome",
        "ru": ["Падение давления", "Один город замечает падение давления. Второй подтверждает поломку насоса. Слух о намеренном отключении воды удаётся опровергнуть."],
        "en": ["A drop in pressure", "One city reports falling water pressure. The other confirms a pump failure. Together they dispel a rumour that someone cut off the water."],
        "zh-Hans": ["水压下降", "一座城市报告水压下降，另一座确认水泵故障。两边一起澄清了有人故意停水的传言。"],
        "ar": ["هبوط الضغط", "تبلغ إحدى المدينتين عن هبوط ضغط المياه وتؤكد الأخرى تعطل مضخة. تبدد المدينتان شائعة قطع المياه عمداً."]
      },
      {
        "id": "crossing",
        "parent": "recovery",
        "kind": "outcome",
        "ru": ["Временная переправа", "После ремонта водопровода те же бригады вместе строят пешеходную переправу. У школьников снова есть дорога на занятия."],
        "en": ["A temporary crossing", "After repairing the water main, the same crews build a footbridge together. Children can walk to school again."],
        "zh-Hans": ["临时便桥", "修好供水主管后，原来的维修队又一起架起一座人行便桥。孩子们终于能步行上学了。"],
        "ar": ["معبر مؤقت", "بعد إصلاح أنبوب المياه، تتعاون الفرق نفسها في بناء جسر للمشاة. يعود الأطفال إلى المدرسة سيراً على الأقدام."]
      }
    ],
    "body": [
      {
        "id": "door",
        "parent": "solution",
        "kind": "solution",
        "ru": ["У двери", "Сестра обещает оставить ужин у двери и уйти. Брат заранее знает, что ему не придётся объяснять, почему он хочет побыть один."],
        "en": ["At the door", "His sister promises to drop off dinner and leave. He knows he will not have to explain why he wants to be alone."],
        "zh-Hans": ["门口的晚餐", "姐姐答应把晚饭放在门口就走。弟弟知道，自己不用解释为什么想独处。"],
        "ar": ["عند الباب", "تعده أخته بأن تترك العشاء عند الباب ثم تنصرف. يعرف أنه لن يضطر إلى شرح رغبته في البقاء وحده."]
      },
      {
        "id": "invite",
        "parent": "door",
        "kind": "outcome",
        "ru": ["Первое приглашение", "Сестра сдерживает слово. Через неделю брат сам звонит и спрашивает, не останется ли она в этот раз на чай."],
        "en": ["The first invitation", "She keeps her word. A week later he calls to ask if she would like to stay for tea this time."],
        "zh-Hans": ["第一次邀请", "姐姐守了约。一周后，弟弟主动打电话，问她这次要不要留下来喝杯茶。"],
        "ar": ["أول دعوة", "تفي أخته بوعدها. بعد أسبوع يتصل بها من تلقاء نفسه ويسألها إن كانت تود البقاء لشرب الشاي هذه المرة."]
      }
    ],
    "atoms": [
      {
        "id": "fork",
        "parent": "impact",
        "kind": "effect",
        "ru": ["Развилка у пустого места", "В мысленном кристалле перед трещиной пустует одно место. Теперь нагрузка огибает его по двум рядам атомов."],
        "en": ["Around a vacancy", "In this imaginary crystal, one site ahead of the crack is empty. Two rows of atoms carry the load around the gap."],
        "zh-Hans": ["空位前的分岔", "在这个假想晶体中，裂纹前方有一个空位。两排原子绕过空位分担载荷。"],
        "ar": ["حول موقع شاغر", "في هذه البلورة المتخيلة موقع شاغر أمام الشق. يتوزع الحمل على صفين من الذرات حول الفراغ."]
      },
      {
        "id": "uneven",
        "parent": "fork",
        "kind": "effect",
        "ru": ["Слабый ряд", "Если один ряд расходится, второму приходится удерживать оба края. В модели трещина поворачивает вдоль слабого ряда."],
        "en": ["The weaker row", "If one row pulls apart, the other has to hold both sides together. In the model the crack turns along the weaker row."],
        "zh-Hans": ["较弱的一排", "一排原子散开后，另一排得独自拉住两边。模型中的裂纹转向较弱的那一排。"],
        "ar": ["الصف الأضعف", "إذا تباعدت ذرات صف واحد، تحمل الصف الآخر عبء ربط الجانبين. في النموذج ينعطف الشق على امتداد الصف الأضعف."]
      }
    ],
    "cells": [
      {
        "id": "alarm",
        "parent": "impact",
        "kind": "cause",
        "ru": ["Эхо тревоги", "В этой модели вторая волна тревоги приходит от клеток, задетых первой атакой. Защита сама создаёт повод продолжать."],
        "en": ["An echo of the alarm", "In this model the second alarm comes from cells hurt in the first attack. The defence itself creates a reason to continue."],
        "zh-Hans": ["警报的回声", "在这个模型中，第二次警报来自第一轮攻击中受损的细胞。防御本身给了攻击继续下去的理由。"],
        "ar": ["صدى الإنذار", "في هذا النموذج يأتي الإنذار الثاني من خلايا تضررت في الهجوم الأول. وهكذا يخلق الدفاع نفسه سبباً للاستمرار."]
      }
    ],
    "city": [
      {
        "id": "twoCalls",
        "parent": "analogy",
        "kind": "cause",
        "ru": ["Два звонка", "Очевидец сообщает о колонне у ворот. В ту же минуту пожарные просят пропустить их. Диспетчеры записывают эти звонки как два разных происшествия."],
        "en": ["Two calls", "A witness reports a convoy at the gates. Firefighters call for access at the same moment. Dispatchers log two separate incidents."],
        "zh-Hans": ["两通电话", "目击者报告门口有车队。与此同时，消防员来电请求放行。调度员把两通电话记成了两起事件。"],
        "ar": ["اتصالان", "يبلغ شاهد عن رتل عند البوابة. في اللحظة نفسها يطلب رجال الإطفاء المرور. تسجل غرفة العمليات بلاغين منفصلين."]
      },
      {
        "id": "singleLog",
        "parent": "twoCalls",
        "kind": "solution",
        "ru": ["Одна запись", "По адресу и времени дежурный связывает оба звонка с одним пожаром. Теперь на посту видно, кто вызвал колонну."],
        "en": ["One incident record", "The duty officer matches the calls by time and address. The checkpoint can now see who requested the convoy."],
        "zh-Hans": ["合并记录", "值班员根据时间和地址确认两通电话说的是同一场火灾。检查站现在能看到是谁派来的车队。"],
        "ar": ["سجل واحد", "يربط المناوب الاتصالين بالحريق نفسه عبر العنوان والتوقيت. يعرف موظفو الحاجز الآن من طلب الرتل."]
      },
      {
        "id": "after",
        "parent": "recovery",
        "kind": "outcome",
        "ru": ["Следующая тревога", "На учениях через месяц машинам из соседнего района открывают проезд ещё до их прибытия к воротам."],
        "en": ["The next alarm", "During a drill a month later, the gate opens for crews from the next district before they even arrive."],
        "zh-Hans": ["下一次警报", "一个月后的演习中，邻区消防车还没到门口，通道就已打开。"],
        "ar": ["الإنذار التالي", "في تدريب بعد شهر، يُفتح الممر أمام فرق الحي المجاور قبل وصولها إلى البوابة."]
      }
    ],
    "galaxy": [
      {
        "id": "halo",
        "parent": "impact",
        "kind": "effect",
        "ru": ["Газ над диском", "Часть газа на время остаётся над диском. В этой истории он слишком горячий и разреженный, чтобы сразу дать начало новым звёздам."],
        "en": ["Above the disc", "Some gas lingers above the disc. In this example it is too hot and diffuse to form stars straight away."],
        "zh-Hans": ["星系盘上方", "部分气体暂时停留在星系盘上方。在这个例子中，气体温度过高，分布太稀，无法立刻形成恒星。"],
        "ar": ["فوق القرص", "يبقى بعض الغاز فوق القرص فترة من الزمن. في هذا المثال تحول حرارته المرتفعة وتخلخله دون تكوّن نجوم فوراً."]
      },
      {
        "id": "mix",
        "parent": "solution",
        "kind": "outcome",
        "ru": ["След прежних звёзд", "Возвращающийся газ несёт элементы, образовавшиеся в старых звёздах. Они входят в состав следующего поколения."],
        "en": ["Traces of earlier stars", "Returning gas carries elements made in earlier stars. Those elements become part of the next generation."],
        "zh-Hans": ["前一代的痕迹", "回落的气体带着上一代恒星合成的元素。这些元素又成为新一代恒星的一部分。"],
        "ar": ["أثر النجوم السابقة", "يحمل الغاز العائد عناصر تكوّنت في نجوم سابقة. تدخل هذه العناصر في تركيب الجيل التالي."]
      }
    ],
    "universe": [
      {
        "id": "third",
        "parent": "analogy",
        "kind": "solution",
        "ru": ["Третий узел", "В другой версии модели два перегруженных узла временно направляют часть потока к третьему, у которого есть свободное место."],
        "en": ["A third node", "In another version of the model, two overloaded nodes temporarily divert part of the flow to a third with room to spare."],
        "zh-Hans": ["第三个节点", "在模型的另一种设定里，两个过载节点暂时把部分物质引向还有余量的第三个节点。"],
        "ar": ["عقدة ثالثة", "في نسخة أخرى من النموذج تحوّل عقدتان مثقلتان جزءاً من التدفق مؤقتاً إلى عقدة ثالثة تتسع له."]
      },
      {
        "id": "relay",
        "parent": "third",
        "kind": "outcome",
        "ru": ["Временный обход", "Пока обход открыт, оба конца прежней нити успевают освободиться. Первый слабый поток снова проходит напрямую."],
        "en": ["A temporary detour", "The detour gives both ends of the old filament time to clear. A faint stream can pass directly between them again."],
        "zh-Hans": ["临时绕行", "绕行让原来那条细丝的两端都有时间腾出空间。一股微弱的物质流又能直接通过了。"],
        "ar": ["مسار مؤقت", "تتيح التحويلة لطرفي الخيط القديم وقتاً لاستعادة سعتهما. يعود تيار خفيف للمرور بينهما مباشرة."]
      },
      {
        "id": "saturation",
        "parent": "third",
        "kind": "effect",
        "ru": ["Цена обхода", "Если узлы не меняют маршрут вовремя, третий тоже переполняется. В модели очаг перегрузки просто смещается."],
        "en": ["Cost of the detour", "If the nodes wait too long to change course, the third fills up too. The model shows the overload moving to a new location."],
        "zh-Hans": ["绕行的代价", "若不及时调整路线，第三个节点也会满载。在这个模型中，过载只是换了地方。"],
        "ar": ["كلفة التحويلة", "إذا تأخرت العقدتان في تغيير المسار، تمتلئ الثالثة أيضاً. ينتقل موضع الحمل الزائد في النموذج إلى مكان آخر."]
      }
    ]
  },
  "crisis": {
    "body": [
      {
        "id": "instalment",
        "parent": "harm",
        "kind": "effect",
        "ru": ["Следующий платёж", "Часть следующей зарплаты уже обещана в счёт долга. Даже если цены не вырастут, на покупки останется меньше."],
        "en": ["The next payment", "Part of the next pay cheque is already owed to the lender. Even if prices stay flat, there will be less to spend."],
        "zh-Hans": ["下一笔还款", "下个月的工资已经有一部分要拿去还债。就算物价不涨，能用来买东西的钱也少了。"],
        "ar": ["القسط التالي", "خُصص جزء من الراتب المقبل لسداد الدين. حتى لو بقيت الأسعار ثابتة، سيقل المبلغ المتاح للمشتريات."]
      },
      {
        "id": "rental",
        "parent": "impact",
        "kind": "solution",
        "ru": ["Если резерва нет", "На выходные уже есть заказы. Семья сравнивает оплату за них со стоимостью аренды машины на два дня."],
        "en": ["No savings left", "Some weekend deliveries are already booked. The family compares the pay with the cost of renting a car for two days."],
        "zh-Hans": ["没有存款时", "周末已有几笔配送订单。家人算了算，这些收入扣除两天租车费后还能剩多少。"],
        "ar": ["عند نفاد المدخرات", "هناك طلبات توصيل مؤكدة لعطلة نهاية الأسبوع. تقارن الأسرة أجرها بتكلفة استئجار سيارة ليومين."]
      },
      {
        "id": "margin",
        "parent": "rental",
        "kind": "outcome",
        "ru": ["Остаток за выходные", "Заказы приносят 120, аренда и топливо обходятся в 80. Первые 40 семья откладывает на ремонт своей машины."],
        "en": ["Weekend balance", "The deliveries bring in 120. Rental and fuel cost 80. The family sets the remaining 40 aside for repairs."],
        "zh-Hans": ["周末结余", "配送收入是120，租车和油费共80。家人把剩下的40存起来，留着修自己的车。"],
        "ar": ["حصيلة العطلة", "بلغت أجرة التوصيل ١٢٠، وبلغت كلفة الإيجار والوقود ٨٠. تدخر الأسرة الأربعين المتبقية لإصلاح سيارتها."]
      }
    ],
    "city": [
      {
        "id": "oven",
        "parent": "impact",
        "kind": "effect",
        "ru": ["Цена одной буханки", "Печь приходится разогревать даже ради небольшой партии. Расходы на топливо теперь делятся на меньшее число буханок."],
        "en": ["The cost of a loaf", "Even a small batch needs a hot oven. The bakery now spreads the cost of heating it across fewer loaves."],
        "zh-Hans": ["每条面包的成本", "哪怕只烤一小批面包，也得预热烤炉。分摊燃料费的面包少了，每条的成本就高了。"],
        "ar": ["تكلفة الرغيف", "يحتاج الخباز إلى تسخين الفرن حتى لدفعة صغيرة. تتوزع كلفة الوقود الآن على عدد أقل من الأرغفة."]
      },
      {
        "id": "jointOrder",
        "parent": "oven",
        "kind": "solution",
        "ru": ["Одна партия на троих", "Три соседних кафе согласуют время доставки. Пекарня собирает их небольшие заказы в одну полную загрузку печи."],
        "en": ["One batch for three", "Three nearby cafés agree on a delivery time. The bakery can now fill the oven once with their combined orders."],
        "zh-Hans": ["三家合烤一炉", "附近三家咖啡馆约好同一时间收货。面包店把三笔小订单合起来，刚好烤满一炉。"],
        "ar": ["دفعة تكفي ثلاثة مقاهٍ", "تتفق ثلاثة مقاهٍ مجاورة على موعد واحد للتسليم. يجمع المخبز طلباتها الصغيرة في دفعة تملأ الفرن."]
      }
    ],
    "atoms": [
      {
        "id": "transit",
        "parent": "analogy",
        "kind": "cause",
        "ru": ["Время в пути", "В модели два электрона проходят одинаковое расстояние. Один из них надолго задерживается в ловушке и приходит позже."],
        "en": ["Time in transit", "Two electrons in the model cover the same distance. One spends a long time in a trap and arrives later."],
        "zh-Hans": ["路上的时间", "在模型中，两个电子走过相同的距离。其中一个在陷阱里滞留了很久，因而较晚到达。"],
        "ar": ["زمن العبور", "يقطع إلكترونان في النموذج المسافة نفسها. يمكث أحدهما طويلاً في المصيدة فيصل متأخراً."]
      }
    ],
    "cells": [
      {
        "id": "parts",
        "parent": "solution",
        "kind": "outcome",
        "ru": ["Старая деталь, новая роль", "В этой модели аминокислоты из разобранного белка входят в состав другого белка, нужного клетке сейчас."],
        "en": ["A new use for old parts", "In this model, amino acids from a dismantled protein become part of a different protein the cell needs now."],
        "zh-Hans": ["旧材料的新用途", "在这个模型中，一个蛋白质分解后产生的氨基酸，成为细胞眼下所需的另一种蛋白质的原料。"],
        "ar": ["دور جديد للمكونات", "في هذا النموذج تدخل الأحماض الأمينية الناتجة عن تفكيك بروتين في تركيب بروتين آخر تحتاجه الخلية الآن."]
      },
      {
        "id": "limit",
        "parent": "parts",
        "kind": "effect",
        "ru": ["Предел экономии", "С каждой новой сборкой клетка тратит энергию. Даже если все детали под рукой, на очередную сборку может не хватить сил."],
        "en": ["The limit of reuse", "Every round of assembly costs energy. Even with all the parts available, the cell may lack the energy to put them together."],
        "zh-Hans": ["再利用的极限", "每次组装都要耗能。即使材料齐全，细胞也可能没有足够的能量把它们组装起来。"],
        "ar": ["حدود إعادة الاستخدام", "تستهلك كل عملية تركيب طاقة. حتى مع توفر جميع المكونات قد تعجز الخلية عن توفير الطاقة اللازمة لجمعها."]
      }
    ],
    "planet": [
      {
        "id": "cartons",
        "parent": "harm",
        "kind": "effect",
        "ru": ["Пустой цех упаковки", "Фабрика отменяет отправку обуви за границу. Местный поставщик остаётся с тысячами коробок, на которых уже напечатан чужой логотип."],
        "en": ["The packaging shop", "A shoe factory cancels an export shipment. Its local supplier is left with thousands of boxes already printed with the client’s logo."],
        "zh-Hans": ["闲置的包装车间", "鞋厂取消了出口订单。当地供应商积压了几千个已经印上客户商标的鞋盒。"],
        "ar": ["ورشة التغليف", "يلغي مصنع أحذية شحنة تصدير. تبقى لدى المورّد المحلي آلاف العلب التي تحمل بالفعل شعار الزبون."]
      },
      {
        "id": "sleeve",
        "parent": "cartons",
        "kind": "solution",
        "ru": ["Съёмная обложка", "Поставщик предлагает нескольким фабрикам одинаковую коробку со сменной обложкой. При отмене заказа он может передать коробки другому покупателю."],
        "en": ["A removable sleeve", "The supplier offers several factories a standard box with a printed sleeve. If one order falls through, another buyer can take the boxes."],
        "zh-Hans": ["可替换的外封", "供应商向几家工厂提供同款纸盒，商标印在可替换的外封上。订单取消时，纸盒还能转给别的买家。"],
        "ar": ["غلاف قابل للتبديل", "يعرض المورّد على عدة مصانع علبة موحدة بغلاف مطبوع قابل للتبديل. إذا ألغي طلب استطاع بيع العلب لزبون آخر."]
      }
    ],
    "galaxy": [
      {
        "id": "blue",
        "parent": "impact",
        "kind": "effect",
        "ru": ["Два снимка", "В этой истории один и тот же диск ещё ярок в видимом свете. На ультрафиолетовом снимке уже заметны пробелы в цепочке молодых звёзд."],
        "en": ["Two images", "In this example, the disc is still bright in visible light. An ultraviolet image already shows gaps in the chain of young stars."],
        "zh-Hans": ["两张影像", "在这个例子中，星系盘在可见光下依然明亮。紫外线影像中，年轻恒星组成的链条已经出现空缺。"],
        "ar": ["صورتان", "في هذا المثال يظل القرص لامعاً في الضوء المرئي. وتظهر في صورة الأشعة فوق البنفسجية فجوات في سلسلة النجوم الفتية."]
      }
    ],
    "universe": [
      {
        "id": "edge",
        "parent": "impact",
        "kind": "effect",
        "ru": ["Тупиковая нить", "В мысленной сети у крайнего узла всего одна связь. Даже когда его соседи снова получают вещество, у него по-прежнему пусто."],
        "en": ["A dead end", "In this imaginary web the outermost node has only one link. Its neighbours regain their supply while it stays empty."],
        "zh-Hans": ["末端的细丝", "在这张假想网络中，边缘节点只有一条连接。邻近节点已经恢复供应，它却依然空空如也。"],
        "ar": ["طريق مسدود", "في هذه الشبكة المتخيلة للعقدة الطرفية وصلة واحدة. تستعيد جاراتها الإمداد وتبقى هي فارغة."]
      },
      {
        "id": "span",
        "parent": "edge",
        "kind": "solution",
        "ru": ["Короткая перемычка", "В модель добавляют короткую нить между крайним узлом и соседним скоплением. Через неё до окраины доходит часть восстановленного потока."],
        "en": ["A short link", "A new filament joins the outer node to a nearby cluster in the model. Part of the restored flow now reaches the edge."],
        "zh-Hans": ["一条短连接", "模型在边缘节点与附近星系团之间加了一条短细丝。恢复的物质流有一部分终于到达边缘。"],
        "ar": ["وصلة قصيرة", "يضيف النموذج خيطاً قصيراً بين العقدة الطرفية وعنقود مجاور. يصل جزء من التدفق المستعاد إلى الطرف عبر هذا الخيط."]
      },
      {
        "id": "audit",
        "parent": "recovery",
        "kind": "outcome",
        "ru": ["Проверка отключением", "В модели соседние нити перекрывают по одной. Пока хотя бы один путь открыт, поток к узлу сохраняется."],
        "en": ["One link at a time", "In the model, neighbouring filaments close one at a time. As long as one route stays open, the node still receives matter."],
        "zh-Hans": ["逐条切断", "模型依次关闭相邻细丝。只要还有一条路连通，节点就能继续接收物质。"],
        "ar": ["وصلة تلو الأخرى", "تُغلق الخيوط المجاورة في النموذج واحداً تلو الآخر. ما دام مسار واحد مفتوحاً تستمر المادة في الوصول إلى العقدة."]
      }
    ]
  },
  "bridge": {
    "city": [
      {
        "id": "broken",
        "parent": "solution",
        "kind": "effect",
        "ru": ["Испытание договора", "Дрель возвращают в срок, но с заевшим патроном. Журнал выдачи показывает, у кого она была, но не объясняет, когда возникла поломка."],
        "en": ["The first test", "A drill comes back on time with a jammed chuck. The log shows who borrowed it but gives no clue when the fault arose."],
        "zh-Hans": ["第一次考验", "电钻按时归还，夹头却卡住了。登记簿能查到谁借过，却看不出是什么时候坏的。"],
        "ar": ["أول اختبار", "تعود المثقبة في موعدها، لكن رأسها عالق. يبيّن السجل من استعارها ولا يبيّن متى وقع العطل."]
      },
      {
        "id": "test",
        "parent": "broken",
        "kind": "solution",
        "ru": ["Проверка вдвоём", "При следующей выдаче сосед и дежурный вместе проверяют инструмент. Старые дефекты отмечают до начала работы."],
        "en": ["A check together", "At the next loan, the borrower and the volunteer test the tool together. They note existing faults before work begins."],
        "zh-Hans": ["一起试用", "下次外借时，借用人和值班邻居一起试用工具。原有的问题在开工前就记下来。"],
        "ar": ["فحص مشترك", "عند الإعارة التالية، يختبر المستعير والمتطوع الأداة معاً ويسجلان العيوب القديمة قبل بدء العمل."]
      },
      {
        "id": "clinic",
        "parent": "broken",
        "kind": "solution",
        "ru": ["Ремонт по субботам", "Соседка, которая умеет чинить дрели, открывает мастерскую по субботам. Жильцы вместе оплачивают замену изношенных деталей."],
        "en": ["Saturday repairs", "A neighbour who can repair drills opens the workshop on Saturdays. Residents share the cost of ordinary wear."],
        "zh-Hans": ["周六维修日", "一位会修电钻的邻居每周六开放工坊。工具正常磨损产生的维修费由大家平摊。"],
        "ar": ["صيانة السبت", "تفتح جارة تجيد إصلاح المثاقب الورشة كل سبت. يتقاسم السكان تكاليف الصيانة الناتجة عن الاستعمال العادي."]
      }
    ],
    "planet": [
      {
        "id": "hours",
        "parent": "solution",
        "kind": "solution",
        "ru": ["Первый день", "Стороны заранее публикуют часы работы перехода и договариваются, куда семьи могут сообщить об отказе в проходе."],
        "en": ["Opening day", "Both sides publish the crossing hours and agree where families can report a refusal of entry."],
        "zh-Hans": ["开放首日", "双方提前公布通行时间，并约定家人被拒绝入境时可以向哪里反映。"],
        "ar": ["يوم الافتتاح", "ينشر الجانبان مواعيد فتح المعبر ويتفقان على جهة تتلقى بلاغات الأسر التي مُنعت من العبور."]
      },
      {
        "id": "delay",
        "parent": "hours",
        "kind": "outcome",
        "ru": ["Опоздание на час", "В первый день часы на двух постах расходятся на час. Наблюдатели сверяют расписания, и ожидающие семьи проходят до закрытия."],
        "en": ["An hour apart", "The two posts use different time zones on day one. Observers reconcile the timetables, and waiting families cross before closing."],
        "zh-Hans": ["相差一小时", "首日两处检查站采用的时区相差一小时。观察员核对时间，排队的家人得以在关门前通行。"],
        "ar": ["فرق ساعة", "يتبع المركزان توقيتين يختلفان بساعة في اليوم الأول. يطابق المراقبون المواعيد وتعبر الأسر المنتظرة قبل الإغلاق."]
      }
    ],
    "atoms": [
      {
        "id": "oneBond",
        "parent": "solution",
        "kind": "outcome",
        "ru": ["Первая пара", "В модели лишь два атома сначала находят подходящих соседей на другом краю. Вокруг этой пары выстраивается следующий ряд."],
        "en": ["The first pair", "In the model, just one pair of atoms initially bonds across the gap. The next row lines up around that pair."],
        "zh-Hans": ["第一对原子", "在模型中，起初只有一对原子跨过缝隙成键。下一排原子围绕这对原子排列起来。"],
        "ar": ["الزوج الأول", "في النموذج يرتبط في البداية زوج واحد من الذرات عبر الفجوة. ينتظم الصف التالي حول هذا الزوج."]
      }
    ],
    "cells": [
      {
        "id": "repeat",
        "parent": "harm",
        "kind": "effect",
        "ru": ["Повтор без ответа", "В этой модели соседняя клетка повторяет сигнал. Пока его некому принять, ещё одно сообщение ничего не меняет."],
        "en": ["An unanswered repeat", "In this model the neighbouring cell sends the signal again. With no receptor to pick it up, another message changes nothing."],
        "zh-Hans": ["重复发送", "在这个模型中，相邻细胞又发送了一次信号。没有受体接收，再多发一次也无济于事。"],
        "ar": ["تكرار بلا جواب", "في هذا النموذج تعيد الخلية المجاورة إرسال الإشارة. في غياب مستقبل يلتقطها لا تغيّر الرسالة الإضافية شيئاً."]
      },
      {
        "id": "return",
        "parent": "recovery",
        "kind": "outcome",
        "ru": ["Обратный сигнал", "В следующем такте модели первая клетка сама получает ответ. Теперь на записи видны две связанные вспышки вместо одной."],
        "en": ["A signal back", "On the next beat of the model, the first cell gets a reply. The recording now shows two linked flashes in place of one."],
        "zh-Hans": ["回传信号", "模型运行到下一拍，第一个细胞也收到了回应。记录中原来的一次闪光变成了前后相连的两次。"],
        "ar": ["إشارة عائدة", "في النبضة التالية من النموذج تتلقى الخلية الأولى رداً. يظهر في التسجيل وميضان مترابطان بدلاً من ومضة واحدة."]
      }
    ],
    "body": [
      {
        "id": "photo",
        "parent": "harm",
        "kind": "solution",
        "ru": ["Старая фотография", "В другой версии этой истории отец находит снимок с первой велопрогулки сына. Он отправляет фотографию с вопросом, помнит ли сын этот маршрут."],
        "en": ["An old photo", "In another version of the story, the father finds a picture of his son’s first bike ride. He sends it and asks if his son remembers the route."],
        "zh-Hans": ["一张旧照片", "在故事的另一种走向中，父亲找到儿子第一次骑车出游的照片。他把照片发过去，问儿子还记不记得那条路。"],
        "ar": ["صورة قديمة", "في رواية أخرى يجد الأب صورة لأول نزهة لابنه بالدراجة. يرسلها إليه ويسأله إن كان يذكر الطريق."]
      },
      {
        "id": "map",
        "parent": "photo",
        "kind": "outcome",
        "ru": ["Ответ на карте", "Сын присылает карту с двумя отметками. Одна у старой переправы, вторая у кафе, где он предлагает встретиться в субботу."],
        "en": ["A map in reply", "His son sends a map with two pins. One marks the old crossing. The other marks a café where he suggests meeting on Saturday."],
        "zh-Hans": ["地图上的回复", "儿子发来一张标了两处地点的地图。一处是从前的渡口，另一处是他提议周六见面的咖啡馆。"],
        "ar": ["خريطة جواباً", "يرسل الابن خريطة بعلامتين. تشير الأولى إلى المعبر القديم والثانية إلى مقهى يقترح أن يلتقيا فيه يوم السبت."]
      },
      {
        "id": "talk",
        "parent": "recovery",
        "kind": "outcome",
        "ru": ["На обратном пути", "Во время поездки отец рассказывает, что тоже боялся позвонить. Сын впервые слышит, как выглядели месяцы молчания с другой стороны."],
        "en": ["On the way back", "During the ride the father admits he was afraid to call too. For the first time his son hears what those silent months felt like on the other side."],
        "zh-Hans": ["回程路上", "骑车回去时，父亲说自己也一直不敢打电话。儿子第一次听到，那几个月的沉默对父亲意味着什么。"],
        "ar": ["في طريق العودة", "يعترف الأب أثناء النزهة بأنه كان يخشى الاتصال أيضاً. يسمع الابن للمرة الأولى كيف عاش أبوه أشهر الصمت."]
      }
    ],
    "galaxy": [
      {
        "id": "oldStars",
        "parent": "solution",
        "kind": "effect",
        "ru": ["Старые попутчики", "В этой истории часть звёзд уже существовала до сближения. Приливные силы перенесли их из галактических дисков в перемычку."],
        "en": ["Older travellers", "Some stars in this example predate the encounter. Tidal forces have drawn them from the galactic discs into the bridge."],
        "zh-Hans": ["旧日的旅伴", "在这个例子中，一部分恒星在星系靠近前就已存在。潮汐力把它们从星系盘拉进了星系桥。"],
        "ar": ["رفاق قدامى", "في هذا المثال سبقت بعض النجوم اللقاء. سحبتها قوى المد من قرصي المجرتين إلى الجسر."]
      },
      {
        "id": "nursery",
        "parent": "recovery",
        "kind": "outcome",
        "ru": ["Два поколения", "На одном участке моста видны и старые звёзды с окраин дисков, и молодые, родившиеся уже в самом потоке газа."],
        "en": ["Two generations", "One stretch of the bridge holds both older stars from the edges of the discs and young ones born in the stream of gas itself."],
        "zh-Hans": ["两代恒星", "在桥的同一段，既有来自星系盘边缘的老恒星，也有在气流中诞生的年轻恒星。"],
        "ar": ["جيلان", "في جزء واحد من الجسر نجوم قديمة من أطراف القرصين وأخرى فتية وُلدت في تيار الغاز نفسه."]
      }
    ],
    "universe": [
      {
        "id": "projection",
        "parent": "solution",
        "kind": "effect",
        "ru": ["Ложная перемычка", "Для другой пары скоплений проверка даёт обратный результат. Галактики выстроились в ряд на небе, но находятся на разных расстояниях."],
        "en": ["A false bridge", "For another pair of clusters, the check gives the opposite result. The galaxies line up on the sky but lie at very different distances."],
        "zh-Hans": ["看似相连", "检验另一对星系团时却得到相反的结果。那些星系在天空中排成一列，实际距离却相差很远。"],
        "ar": ["جسر ظاهري", "يعطي الفحص لزوج آخر من العناقيد نتيجة معاكسة. تصطف المجرات في السماء لكنها تقع على مسافات متباعدة."]
      },
      {
        "id": "sideways",
        "parent": "projection",
        "kind": "outcome",
        "ru": ["Вид сбоку", "Наблюдатель поворачивает объёмную карту. Кажущаяся нить распадается на три далёкие друг от друга группы."],
        "en": ["A side view", "The observer turns the three-dimensional map sideways. The apparent filament splits into three widely separated groups."],
        "zh-Hans": ["从侧面看", "观察者把三维地图转到侧面。看似连续的细丝分成了三组相距很远的星系。"],
        "ar": ["من الجانب", "يدير الراصد الخريطة الثلاثية الأبعاد ليراها من الجانب. ينقسم الخيط الظاهري إلى ثلاث مجموعات متباعدة."]
      }
    ]
  },
  "blockage": {
    "city": [
      {
        "id": "pier",
        "parent": "solution",
        "kind": "effect",
        "ru": ["Затор переехал", "Два полных автобуса прибывают к причалу за минуту до отплытия. На пароме хватает мест только для пассажиров одного из них."],
        "en": ["The queue moves", "Two full buses reach the pier a minute before departure. The ferry has room for only one busload."],
        "zh-Hans": ["拥堵换了位置", "两辆满载的公交车在开船前一分钟一起到站。渡轮只装得下一车乘客。"],
        "ar": ["انتقل الطابور", "تصل حافلتان ممتلئتان إلى الرصيف قبل الإبحار بدقيقة. لا تتسع العبّارة إلا لركاب حافلة واحدة."]
      },
      {
        "id": "shifts",
        "parent": "pier",
        "kind": "solution",
        "ru": ["Два начала смены", "Соседние предприятия сдвигают начало второй смены на один рейс парома. Теперь автобусы привозят по одной бригаде к каждому отплытию."],
        "en": ["Staggered starts", "One employer starts a shift one sailing later than its neighbour. The buses now bring one crew to each departure."],
        "zh-Hans": ["错峰上班", "两家相邻企业把上班时间错开一个船次。每次开船前，公交车只送来一个班组。"],
        "ar": ["مواعيد متباعدة", "يؤخر أحد المصانع بدء مناوبته بمقدار رحلة واحدة عن المصنع المجاور. تصل الآن مجموعة واحدة مع كل إبحار."]
      },
      {
        "id": "extra",
        "parent": "pier",
        "kind": "solution",
        "ru": ["Дополнительный рейс", "В часы пик к соседнему причалу подходит второй паром. Один автобус меняет конечную остановку."],
        "en": ["A second sailing", "A second ferry serves a nearby pier at rush hour. One bus route changes its last stop."],
        "zh-Hans": ["增开渡轮", "高峰时段，第二艘渡轮停靠附近的另一座码头。其中一条公交线把终点站改到了那里。"],
        "ar": ["رحلة إضافية", "تخدم عبّارة ثانية رصيفاً قريباً في ساعة الذروة. يتغير موقف النهاية لإحدى الحافلتين."]
      }
    ],
    "planet": [
      {
        "id": "berth",
        "parent": "recovery",
        "kind": "effect",
        "ru": ["Очередь в порту", "Несколько судов с разными датами прибытия приходят почти одновременно. У причалов их ждут одни и те же краны."],
        "en": ["A queue at the port", "Ships due on different dates arrive almost together. They all need the same cranes at the quay."],
        "zh-Hans": ["港口排队", "原本应分几天到港的货轮几乎同时抵达。它们都要用码头上那几台起重机。"],
        "ar": ["طابور في الميناء", "تصل سفن كانت مواعيدها متباعدة في وقت واحد تقريباً. وتحتاج كلها إلى الرافعات نفسها على الرصيف."]
      },
      {
        "id": "slots",
        "parent": "berth",
        "kind": "solution",
        "ru": ["Новое расписание", "Порт назначает каждому судну время разгрузки. Перевозчики подают грузовики к этому часу и освобождают место у складов."],
        "en": ["Revised time slots", "The port assigns each ship an unloading time. Hauliers send trucks for that hour, freeing space near the warehouses."],
        "zh-Hans": ["重新排期", "港口为每艘船安排卸货时段。运输公司按时派车，仓库门前就有了空位。"],
        "ar": ["جدول جديد", "يحدد الميناء موعد تفريغ لكل سفينة. ترسل شركات النقل شاحناتها في ذلك الموعد، فتتسع الساحة أمام المخازن."]
      },
      {
        "id": "factory",
        "parent": "impact",
        "kind": "solution",
        "ru": ["Пока детали в пути", "Завод меняет очерёдность сборки. Сначала выпускают модели, для которых на складе есть все детали."],
        "en": ["While parts are at sea", "The factory changes its assembly schedule. It starts with models for which all the parts are in stock."],
        "zh-Hans": ["等待零件期间", "工厂调整生产顺序，先组装仓库里零件齐全的型号。"],
        "ar": ["ريثما تصل القطع", "يغيّر المصنع ترتيب التجميع. يبدأ بالطرازات التي تتوفر جميع قطعها في المخزن."]
      },
      {
        "id": "buffer",
        "parent": "factory",
        "kind": "outcome",
        "ru": ["Выигранное время", "У линии появляется несколько дней работы. Когда контейнеры прибывают, бригада возвращается к отложенной партии."],
        "en": ["Time gained", "The line has several more days of work. When the containers arrive, the crew returns to the postponed batch."],
        "zh-Hans": ["争取时间", "生产线又能运转几天。集装箱到货后，工人接着完成搁置的那批订单。"],
        "ar": ["وقت إضافي", "يستمر العمل على الخط عدة أيام أخرى. عندما تصل الحاويات، يعود الفريق إلى الدفعة المؤجلة."]
      }
    ],
    "atoms": [
      {
        "id": "vacancy",
        "parent": "solution",
        "kind": "effect",
        "ru": ["Куда ушла пустота", "Атом справа занимает пустое место слева. За тот же миг пустое место сдвигается на один шаг вправо."],
        "en": ["The moving vacancy", "An atom on the right fills a gap on its left. In the same instant, the gap moves one step to the right."],
        "zh-Hans": ["空位往哪儿走", "右边的原子跳进左边的空位。同一瞬间，空位向右移了一格。"],
        "ar": ["حركة الفراغ", "تشغل ذرّة من اليمين موقعاً فارغاً على يسارها. في اللحظة نفسها ينتقل الفراغ خطوة إلى اليمين."]
      },
      {
        "id": "backtrack",
        "parent": "vacancy",
        "kind": "effect",
        "ru": ["Прыжок назад", "Иногда тот же атом тут же возвращается. На схеме видны два прыжка, а примесь осталась там, где была."],
        "en": ["A jump back", "Sometimes the same atom jumps straight back. The diagram shows two jumps, yet the impurity ends up where it started."],
        "zh-Hans": ["跳回原处", "有时同一个原子立刻又跳了回去。图上记录了两次跳跃，杂质原子却还在原处。"],
        "ar": ["قفزة إلى الخلف", "تعود الذرّة نفسها أحياناً على الفور. يسجّل الرسم قفزتين وتبقى ذرّة الشائبة حيث بدأت."]
      }
    ],
    "cells": [
      {
        "id": "threshold",
        "parent": "analogy",
        "kind": "cause",
        "ru": ["Слабый сигнал", "На этом участке напряжение меняется совсем немного. Открывается слишком мало каналов, чтобы возник новый импульс."],
        "en": ["A weak signal", "The voltage here changes only slightly. Too few channels open to trigger another impulse."],
        "zh-Hans": ["微弱的信号", "这片细胞膜上的电压只变了一点。打开的通道太少，不足以触发新的电脉冲。"],
        "ar": ["إشارة ضعيفة", "يتغيّر الجهد هنا قليلاً. تفتح قنوات قليلة لا تكفي لإطلاق نبضة جديدة."]
      },
      {
        "id": "overlap",
        "parent": "threshold",
        "kind": "solution",
        "ru": ["Пока первый не затих", "Второй сигнал приходит, пока ещё действует первый. Вместе они доводят напряжение до порога, и импульс идёт дальше."],
        "en": ["Before the first fades", "A second signal arrives while the first is still active. Together they bring the voltage to the threshold, and the impulse travels on."],
        "zh-Hans": ["赶在信号消退前", "第一个信号还没消退，第二个就到了。两者叠加使电压达到阈值，电脉冲继续传递。"],
        "ar": ["قبل أن تخفت الأولى", "تصل إشارة ثانية قبل أن تخفت الأولى. ترفعان الجهد معاً إلى العتبة اللازمة فتنتقل النبضة إلى الجزء التالي."]
      }
    ],
    "body": [
      {
        "id": "unopened",
        "parent": "impact",
        "kind": "effect",
        "ru": ["Лишний билет", "Старшая сестра покупает два билета в театр. Мать не передаёт приглашение, и за полчаса до спектакля одно место всё ещё свободно."],
        "en": ["A spare ticket", "The older sister buys two theater tickets. Their mother holds back the invitation. Half an hour before the show, one seat is still free."],
        "zh-Hans": ["多出的一张票", "姐姐买了两张戏票。母亲没把邀请转告妹妹。离开场只剩半小时，另一张票还在姐姐手里。"],
        "ar": ["تذكرة زائدة", "تشتري الأخت الكبرى تذكرتين للمسرح. لا تنقل الأم الدعوة إلى الصغرى، وقبل العرض بنصف ساعة يبقى مقعد شاغراً."]
      },
      {
        "id": "ticket",
        "parent": "unopened",
        "kind": "solution",
        "ru": ["Фото билета", "Старшая отправляет сестре фотографию билета. В ответ сразу приходит вопрос «Встречаемся у кассы или в зале?»"],
        "en": ["A photo of the ticket", "The older sister sends her sister a photo of the ticket. A reply comes at once. “Shall we meet at the box office or inside?”"],
        "zh-Hans": ["戏票的照片", "姐姐把戏票拍下来发给妹妹。妹妹马上回复“在售票处见，还是进去再碰头？”"],
        "ar": ["صورة التذكرة", "ترسل الكبرى صورة التذكرة إلى أختها، فتردّ فوراً «نلتقي عند شبّاك التذاكر أم في القاعة؟»"]
      },
      {
        "id": "interval",
        "parent": "ticket",
        "kind": "outcome",
        "ru": ["В антракте", "В антракте выясняется, что младшая сестра впервые услышала о спектакле за полчаса до начала. Отказа так и не было."],
        "en": ["At intermission", "At intermission the older sister learns that the younger one first heard about the show half an hour before it began. She never said no."],
        "zh-Hans": ["幕间休息", "幕间休息时，姐姐才知道妹妹开场前半小时才听说这场戏。妹妹从来没有拒绝过她。"],
        "ar": ["في الاستراحة", "تكتشف الكبرى في الاستراحة أن أختها لم تسمع بالعرض إلا قبل بدايته بنصف ساعة. لم ترفض الدعوة قط."]
      }
    ],
    "galaxy": [
      {
        "id": "dustHeat",
        "parent": "impact",
        "kind": "effect",
        "ru": ["Тёплая пыль", "Поглотив свет звёзд, пылинки нагреваются. Теперь они сами излучают в инфракрасном диапазоне."],
        "en": ["Warm dust", "Starlight heats the dust grains as they absorb it. The grains then give off infrared radiation of their own."],
        "zh-Hans": ["发热的尘埃", "尘埃颗粒吸收星光后升温，开始向外发出红外辐射。"],
        "ar": ["غبار دافئ", "تسخن حبيبات الغبار عندما تمتص ضوء النجوم، ثم تصدر بدورها أشعة تحت حمراء."]
      },
      {
        "id": "infrared",
        "parent": "dustHeat",
        "kind": "outcome",
        "ru": ["Две карты рукава", "На инфракрасной карте тёмный провал светится. По тёплой пыли уже видно, где скрыт источник энергии, хотя звёзд ещё не различить."],
        "en": ["Two maps of one arm", "The dark gap glows on an infrared map. Warm dust marks the hidden energy source before individual stars come into view."],
        "zh-Hans": ["同一旋臂的两张图", "在红外图上，原本漆黑的空隙亮了起来。还看不清单颗恒星，温热的尘埃已标出能量来源的位置。"],
        "ar": ["خريطتان للذراع نفسها", "تضيء الفجوة المظلمة في خريطة الأشعة تحت الحمراء. يكشف الغبار الدافئ موقع مصدر الطاقة قبل أن تظهر النجوم منفردة."]
      }
    ],
    "universe": [
      {
        "id": "neutralIsland",
        "parent": "solution",
        "kind": "effect",
        "ru": ["Островки водорода", "В плотном облаке свободные электроны чаще встречаются с протонами. Здесь водород быстрее становится нейтральным и снова поглощает фотоны."],
        "en": ["Islands of hydrogen", "In a dense cloud, free electrons meet protons more often. Hydrogen turns neutral again faster here and absorbs more photons."],
        "zh-Hans": ["中性氢孤岛", "在浓密的气体云里，自由电子更容易遇到质子。这里的氢更快恢复中性，再次吸收光子。"],
        "ar": ["جزر الهيدروجين", "في سحابة كثيفة تلتقي الإلكترونات الحرة بالبروتونات أكثر. يستعيد الهيدروجين تعادله بسرعة أكبر ويعود إلى امتصاص الفوتونات."]
      }
    ]
  },
  "reserve": {
    "body": [
      {
        "id": "twoNames",
        "parent": "solution",
        "kind": "effect",
        "ru": ["Две подписи", "Дедушка узнаёт на снимке старшего брата. На обороте рукой бабушки написано другое имя. Внуки откладывают фотографию для проверки."],
        "en": ["Two names", "Grandfather recognises his older brother. Grandmother wrote a different name on the back. The grandchildren put the photo aside to check."],
        "zh-Hans": ["两个名字", "爷爷认出照片里是自己的哥哥。奶奶却在背面写了另一个名字。孙辈把这张照片留出来核对。"],
        "ar": ["اسمان", "يتعرف الجد على أخيه الأكبر في الصورة. لكن الجدة كتبت اسماً آخر على ظهرها. يضع الأحفاد الصورة جانباً للتحقق."]
      },
      {
        "id": "letter",
        "parent": "twoNames",
        "kind": "outcome",
        "ru": ["Письмо из конверта", "В том же конверте лежит письмо. Бабушка благодарит человека, который сделал снимок. Его имя и оказалось на обороте."],
        "en": ["The letter inside", "A letter in the same envelope thanks the photographer. His name matches the one Grandmother wrote on the back."],
        "zh-Hans": ["信封里的线索", "同一只信封里还有一封信。奶奶在信中感谢拍照的人，名字正好与照片背面的一致。"],
        "ar": ["رسالة في الظرف", "في الظرف رسالة تشكر فيها الجدة من التقط الصورة. اسمه هو المكتوب على ظهرها."]
      },
      {
        "id": "caption",
        "parent": "letter",
        "kind": "outcome",
        "ru": ["Две роли", "На семейной копии появляются две строки. Теперь внуки знают, кто стоял перед камерой и кто держал её в руках."],
        "en": ["Two roles", "The family copy gets two lines of credit. The grandchildren now know who stood in front of the camera and who held it."],
        "zh-Hans": ["两种身份", "给家人的副本上多了两行说明。孙辈们终于知道谁站在镜头前，谁拿着相机。"],
        "ar": ["دوران", "يكتب الأحفاد سطرين على نسخة العائلة. يعرفون الآن من وقف أمام العدسة ومن حمل الكاميرا."]
      }
    ],
    "city": [
      {
        "id": "balance",
        "parent": "analogy",
        "kind": "solution",
        "ru": ["Обратная поездка", "Прокат даёт скидку тем, кто утром едет из центра на окраину и оставляет велосипед у пустой станции."],
        "en": ["The return trip", "The operator discounts morning rides from the centre to empty stations in residential districts."],
        "zh-Hans": ["反向骑行", "租车平台给早晨从市中心骑到住宅区空站点的用户打折。"],
        "ar": ["رحلة العودة", "تقدم الشركة خصماً لمن ينطلق صباحاً من وسط المدينة ويعيد الدراجة إلى محطة فارغة في الأحياء السكنية."]
      },
      {
        "id": "student",
        "parent": "balance",
        "kind": "outcome",
        "ru": ["Один велосипед, две поездки", "Студент едет из центра на занятия. У входа в колледж велосипед сразу берёт житель соседнего дома и едет на работу."],
        "en": ["One bike, two trips", "A student rides out from the centre to college. At the gate, a nearby resident picks up the bike and rides to work."],
        "zh-Hans": ["一车两程", "学生从市中心骑车去上课。到了校门口，住在附近的上班族接着骑这辆车去工作。"],
        "ar": ["دراجة لرحلتين", "يركب طالب دراجة من المركز إلى كليته. عند البوابة يأخذها أحد سكان الحي وينطلق إلى عمله."]
      },
      {
        "id": "gap",
        "parent": "balance",
        "kind": "effect",
        "ru": ["Где скидка бессильна", "До самой дальней станции утром почти никто не едет из центра. Фургон начинает свой маршрут с этого района."],
        "en": ["Where the discount fails", "Almost nobody rides out to the last stop in the morning. The van makes that district its first stop."],
        "zh-Hans": ["折扣的局限", "早晨几乎没人从市中心骑到最远的站点。调度车把这个街区排在第一站。"],
        "ar": ["حدود الخصم", "قلّما يركب أحد من المركز إلى المحطة الأخيرة صباحاً. لذلك تبدأ شاحنة التوزيع جولتها من ذلك الحي."]
      }
    ],
    "atoms": [
      {
        "id": "mirrors",
        "parent": "solution",
        "kind": "solution",
        "ru": ["Между зеркалами", "Два зеркала возвращают свет в слой возбуждённых атомов. При каждом проходе те же фотоны могут вызвать новое излучение."],
        "en": ["Between mirrors", "Two mirrors send light back through the excited atoms. On each pass, the same photons can trigger further emission."],
        "zh-Hans": ["两面镜子之间", "两面镜子把光反射回受激原子之间。每次通过时，同一批光子都有机会引发更多受激辐射。"],
        "ar": ["بين مرآتين", "تعيد مرآتان الضوء عبر طبقة الذرّات المثارة. وفي كل عبور يمكن للفوتونات نفسها أن تحفّز انبعاثاً جديداً."]
      },
      {
        "id": "beam",
        "parent": "mirrors",
        "kind": "outcome",
        "ru": ["Окно для луча", "Одно зеркало пропускает часть света. За ним появляется узкий луч, а оставшийся свет продолжает ходить между зеркалами."],
        "en": ["A way out for the beam", "One mirror lets some light through. A narrow beam emerges while the remaining light continues to bounce between the mirrors."],
        "zh-Hans": ["光束的出口", "其中一面镜子能透过一部分光。镜后射出一道窄光束，其余的光仍在两面镜子间往返。"],
        "ar": ["منفذ للشعاع", "تسمح إحدى المرآتين بمرور جزء من الضوء. يخرج شعاع ضيق، فيما يواصل الضوء الباقي التردّد بين المرآتين."]
      }
    ],
    "cells": [
      {
        "id": "earlyDusk",
        "parent": "solution",
        "kind": "effect",
        "ru": ["Ранние сумерки", "В модели к темноте осталось восемь порций крахмала. До рассвета десять часов. При расходе одной порции в час на последние два часа запаса не хватит."],
        "en": ["An early dusk", "In this model, eight units of starch remain at dusk, ten hours before dawn. At one unit an hour, the cell will run out two hours early."],
        "zh-Hans": ["天黑得早", "在这个模型中，天黑时还剩八份淀粉，离天亮却有十小时。每小时消耗一份，最后两小时就会断粮。"],
        "ar": ["غروب مبكر", "في هذا النموذج تبقى ثماني وحدات من النشا عند الغروب، ويتبقّى عشر ساعات حتى الفجر. بمعدّل وحدة في الساعة ينفد المخزون قبل الفجر بساعتين."]
      },
      {
        "id": "slowRelease",
        "parent": "earlyDusk",
        "kind": "solution",
        "ru": ["Десятая часть", "В другом варианте модели за час расщепляется десятая часть исходного запаса. Сахара поступает меньше, зато даже перед рассветом в зерне ещё есть крахмал."],
        "en": ["One tenth at a time", "In another version of the model, a tenth of the initial store breaks down each hour. Less sugar arrives per hour, but starch lasts until dawn."],
        "zh-Hans": ["每小时十分之一", "在另一种模型里，每小时分解最初储量的十分之一。每小时得到的糖少了些，但临近天亮时仍有淀粉可用。"],
        "ar": ["عُشر المخزون", "في نسخة أخرى من النموذج يتحلّل كل ساعة عُشر الكمية الأصلية. يصل سكر أقل في الساعة، لكن النشا يكفي حتى الفجر."]
      }
    ],
    "planet": [
      {
        "id": "reefers",
        "parent": "solution",
        "kind": "effect",
        "ru": ["Пустой, но не тот", "В порт вернулись обычные контейнеры. У причала ждёт партия замороженной рыбы, а ни в одном из прибывших контейнеров нет холодильной установки."],
        "en": ["The wrong kind of empty", "Standard containers return to port. A shipment of frozen fish is waiting at the quay, but none of the containers has a refrigeration unit."],
        "zh-Hans": ["空箱也有区别", "运回港口的都是普通集装箱。码头正等着发走一批冻鱼，可这批箱子一个也没有制冷设备。"],
        "ar": ["حاويات من نوع آخر", "تعود إلى الميناء حاويات عادية. تنتظر على الرصيف شحنة سمك مجمّد، ولا توجد وحدة تبريد في أيّ من الحاويات العائدة."]
      },
      {
        "id": "coldRoute",
        "parent": "reefers",
        "kind": "solution",
        "ru": ["Фрукты туда, рыба обратно", "За границей разгрузили партию фруктов. Перевозчик отправляет пустые рефрижераторы к рыбному порту и меняет температуру перед погрузкой."],
        "en": ["Fruit out, fish back", "A fruit shipment has just been unloaded overseas. The carrier sends the empty refrigerated containers to the fishing port and resets the temperature before loading."],
        "zh-Hans": ["去程水果，回程冻鱼", "海外港口刚卸完一批水果。承运人把腾出的冷藏箱送往渔港，装鱼前重新设定温度。"],
        "ar": ["فاكهة ذهاباً وسمك إياباً", "فُرّغت للتوّ شحنة فاكهة في ميناء بالخارج. يرسل الناقل حاويات التبريد الفارغة إلى ميناء الصيد ويضبط حرارتها قبل التحميل."]
      },
      {
        "id": "cargoList",
        "parent": "reefers",
        "kind": "solution",
        "ru": ["Две строки в реестре", "Порты двух стран начинают отдельно считать обычные и холодильные контейнеры. Нехватка видна ещё до выхода судна в обратный рейс."],
        "en": ["Two lines in the register", "Ports in both countries count standard and refrigerated containers separately. A shortfall shows up before the return voyage begins."],
        "zh-Hans": ["分开登记", "两国港口把普通箱和冷藏箱分开统计。货船返航前，哪种箱子不够就已经一目了然。"],
        "ar": ["سطران في السجل", "تحصي موانئ البلدين الحاويات العادية والمبرّدة كلّاً على حدة. يظهر النقص قبل أن تبدأ السفينة رحلة العودة."]
      }
    ],
    "galaxy": [
      {
        "id": "gasRing",
        "parent": "recovery",
        "kind": "effect",
        "ru": ["Кольцо у ядра", "Часть газа замедляет движение к центру и скапливается в кольце вокруг ядра. До самой чёрной дыры ему ещё далеко."],
        "en": ["A ring around the nucleus", "Some of the gas slows its inward drift and collects in a ring around the nucleus, still far from the black hole itself."],
        "zh-Hans": ["星系核周围的气体环", "一部分气体向内移动的速度慢了下来，在星系核周围聚成一圈，离黑洞本身还很远。"],
        "ar": ["حلقة حول النواة", "تتباطأ حركة جزء من الغاز نحو المركز ويتجمّع في حلقة حول النواة. ولا يزال بعيداً عن الثقب الأسود نفسه."]
      },
      {
        "id": "starRing",
        "parent": "gasRing",
        "kind": "outcome",
        "ru": ["Ожерелье из звёзд", "В самых плотных частях кольца облака сжимаются под действием собственной тяжести. Вокруг тусклого ядра загораются молодые звёздные скопления."],
        "en": ["A necklace of stars", "In the densest parts of the ring, clouds collapse under their own gravity. Young star clusters light up around the dim nucleus."],
        "zh-Hans": ["恒星项链", "环上最密集的气体云在自身引力下坍缩。暗淡的星系核周围亮起了一圈年轻星团。"],
        "ar": ["عقد من النجوم", "في أكثف أجزاء الحلقة تنهار السحب تحت تأثير جاذبيتها. تضيء عناقيد نجمية فتية حول النواة الخافتة."]
      }
    ],
    "universe": [
      {
        "id": "twoClouds",
        "parent": "solution",
        "kind": "effect",
        "ru": ["Два облака", "В одной области выбросы сверхновой достигают первого облака, а второе остаётся в стороне. Даже у соседних облаков теперь разный состав."],
        "en": ["Two clouds", "Ejecta from a supernova reach one gas cloud but miss another nearby. The two clouds now have different chemical compositions."],
        "zh-Hans": ["相邻的两团气体", "超新星抛出的物质抵达了一团气体云，却错过了旁边那团。相邻的两团气体从此有了不同的化学成分。"],
        "ar": ["سحابتان", "تصل المواد المقذوفة من انفجار مستعر أعظم إلى سحابة غاز وتفوت أخرى مجاورة. يختلف الآن التركيب الكيميائي للسحابتين."]
      },
      {
        "id": "spectra",
        "parent": "twoClouds",
        "kind": "outcome",
        "ru": ["След в спектре", "Из облаков рождаются две похожие по температуре звезды. В спектре первой сильнее видны линии тех элементов, которые принёс взрыв."],
        "en": ["A trace in the spectrum", "The clouds form two stars of similar temperature. The first star’s spectrum shows stronger lines from the elements carried by the blast."],
        "zh-Hans": ["光谱里的痕迹", "两团气体各形成了一颗温度相近的恒星。爆炸带来的元素在第一颗恒星的光谱中留下了更强的谱线。"],
        "ar": ["أثر في الطيف", "تولد في السحابتين نجمتان متقاربتان في الحرارة. تظهر في طيف الأولى خطوط أقوى للعناصر التي حملها الانفجار."]
      }
    ]
  },
  "pulse": {
    "city": [
      {
        "id": "pedestrians",
        "parent": "solution",
        "kind": "effect",
        "ru": ["Цена приоритета", "После нескольких автобусов подряд у перехода собирается толпа. Пешеходы всё дольше ждут своей очереди."],
        "en": ["The cost of priority", "After several buses in a row, a crowd builds up at the crossing. Pedestrians wait longer for their turn."],
        "zh-Hans": ["优先通行的代价", "几辆公交车接连通过后，人行横道旁聚起了人群。行人等待的时间越来越长。"],
        "ar": ["ثمن الأولوية", "بعد مرور حافلات متتالية يتجمع الناس عند المعبر. يطول انتظار المشاة لدورهم."]
      },
      {
        "id": "walk",
        "parent": "pedestrians",
        "kind": "solution",
        "ru": ["Пауза для перехода", "После одного продления зелёного светофор даёт пешеходам полный интервал для перехода. Следующий автобус подхватывает волну за перекрёстком."],
        "en": ["A pause to cross", "After one green extension, pedestrians get a full crossing interval. The next bus rejoins the wave beyond the junction."],
        "zh-Hans": ["留出过街时间", "延长一次绿灯后，信号灯给行人留出完整的过街时段。下一辆公交车在路口之后重新跟上绿波。"],
        "ar": ["مهلة للعبور", "بعد تمديد واحد للضوء الأخضر يحصل المشاة على وقتهم الكامل للعبور. تلحق الحافلة التالية بالموجة بعد التقاطع."]
      }
    ],
    "universe": [
      {
        "id": "pair",
        "parent": "analogy",
        "kind": "cause",
        "ru": ["Два одинаковых маяка", "В этой модели два маяка посылают по вспышке в секунду. От одного сигнал идёт гораздо дольше."],
        "en": ["Twin beacons", "In this model, two beacons each emit one flash per second. The signal from one takes much longer to arrive."],
        "zh-Hans": ["一对相同的信标", "在这个设想中，两个信标每秒各闪一次。其中一个信标发出的光要经过更久才能到达。"],
        "ar": ["منارتان متماثلتان", "في هذا النموذج ترسل كل منارة ومضة كل ثانية. تستغرق إشارة إحداهما وقتاً أطول بكثير لتصل."]
      },
      {
        "id": "arrivals",
        "parent": "pair",
        "kind": "effect",
        "ru": ["Часы приёмника", "Между вспышками ближнего маяка приёмник отсчитывает 1,1 секунды. Между вспышками дальнего проходит 2 секунды."],
        "en": ["The receiver’s clock", "The receiver measures 1.1 seconds between flashes from the nearer beacon and 2 seconds between flashes from the farther one."],
        "zh-Hans": ["接收器的时钟", "接收器测得，近处信标的闪光间隔为1.1秒，远处信标的闪光间隔为2秒。"],
        "ar": ["ساعة المستقبل", "يقيس المستقبل ١٫١ ثانية بين ومضات المنارة الأقرب وثانيتين بين ومضات المنارة الأبعد."]
      },
      {
        "id": "compare",
        "parent": "arrivals",
        "kind": "solution",
        "ru": ["Сверка записей", "В этом примере интервалы растянулись в 1,1 и 2 раза. Приёмник делит каждый интервал на свой коэффициент и в обоих случаях получает секунду."],
        "en": ["Checking the records", "In this example, the intervals stretch by factors of 1.1 and 2. Dividing each interval by its own factor gives one second for both."],
        "zh-Hans": ["核对记录", "在这个例子里，时间间隔分别拉长到原来的1.1倍和2倍。接收器除以各自的倍数后，都得到1秒。"],
        "ar": ["مقارنة التسجيلات", "في هذا المثال زادت الفترتان بمعاملين قدرهما ١٫١ و٢. بقسمة كل فترة على معاملها نحصل على ثانية واحدة في الحالتين."]
      }
    ],
    "atoms": [
      {
        "id": "echoTime",
        "parent": "recovery",
        "kind": "outcome",
        "ru": ["Через пять миллисекунд", "В модели второй импульс приходит через пять миллисекунд после первого. Ещё через пять миллисекунд возникает эхо."],
        "en": ["Five milliseconds later", "In this model, the second pulse comes five milliseconds after the first. The echo follows five milliseconds later."],
        "zh-Hans": ["再过五毫秒", "在这个模型中，第二个脉冲在第一个脉冲后五毫秒到来。再过五毫秒，回波出现。"],
        "ar": ["بعد خمسة أجزاء من الألف", "في هذا النموذج تأتي النبضة الثانية بعد الأولى بخمسة أجزاء من ألف من الثانية. وبعد مثل هذه المدّة يظهر الصدى."]
      },
      {
        "id": "echoShift",
        "parent": "echoTime",
        "kind": "outcome",
        "ru": ["Двойной сдвиг", "В следующем опыте второй импульс сдвигается на миллисекунду позже. Эхо смещается сразу на две и достигает пика на двенадцатой миллисекунде."],
        "en": ["Twice the shift", "In the next trial, the second pulse comes one millisecond later. The echo shifts by two, peaking at twelve milliseconds."],
        "zh-Hans": ["两倍的延迟", "下一次实验把第二个脉冲推迟一毫秒。回波却推迟了两毫秒，峰值出现在第十二毫秒。"],
        "ar": ["تأخير مضاعف", "في التجربة التالية تتأخر النبضة الثانية جزءاً من ألف من الثانية، فيتأخر الصدى ضعفي ذلك وتبلغ شدته ذروتها عند ١٢ جزءاً من ألف من الثانية."]
      }
    ],
    "cells": [
      {
        "id": "cellStrip",
        "parent": "solution",
        "kind": "cause",
        "ru": ["Узкая перемычка", "В этой культуре две группы клеток соприкасаются только вдоль узкой полоски. Через неё возбуждение переходит с одного участка на другой."],
        "en": ["A narrow bridge", "In this culture the two groups of cells touch only along a narrow strip. Excitation travels through it from one patch to the other."],
        "zh-Hans": ["狭窄的连接带", "在这份培养物中，两群细胞只沿着一条狭窄的细胞带接触。兴奋沿这条带子从一侧传到另一侧。"],
        "ar": ["جسر ضيّق", "في هذه المزرعة الخلوية تتصل المجموعتان عبر شريط ضيّق فقط. تعبره موجة التنبيه من مجموعة إلى الأخرى."]
      },
      {
        "id": "cellLag",
        "parent": "cellStrip",
        "kind": "outcome",
        "ru": ["На кадр позже", "На замедленной записи одна группа каждый раз начинает сокращаться чуть позже другой. Отставание сохраняется от удара к удару и не растёт."],
        "en": ["One frame later", "In slow motion, one group always starts to contract just after the other. The delay stays the same from beat to beat."],
        "zh-Hans": ["慢了一帧", "慢放时能看到，其中一群细胞每次都稍晚一点开始收缩。每次搏动的时差保持不变，没有越拉越大。"],
        "ar": ["بعد لقطة واحدة", "يُظهر التسجيل البطيء أن إحدى المجموعتين تبدأ الانقباض بعد الأخرى بقليل في كل مرة. يبقى الفارق ثابتاً من نبضة إلى التالية."]
      }
    ],
    "body": [
      {
        "id": "rehearsal",
        "parent": "harm",
        "kind": "effect",
        "ru": ["Четверг какой недели", "На холодильнике две записки о репетиции дочери. В обеих написано «в четверг». Отец берёт отгул на неделю раньше срока."],
        "en": ["Which Thursday?", "Two notes on the fridge mention their daughter’s rehearsal. Both say “Thursday.” Her father takes the day off a week too early."],
        "zh-Hans": ["哪个星期四", "冰箱上有两张女儿排练的留言条，都只写着“星期四”。爸爸把假请早了一个星期。"],
        "ar": ["أي خميس؟", "على الثلاجة ورقتان عن بروفة الابنة. كُتب على كلتيهما «الخميس». يأخذ الأب إجازة قبل الموعد بأسبوع."]
      },
      {
        "id": "voice",
        "parent": "rehearsal",
        "kind": "solution",
        "ru": ["Голос по дороге домой", "После репетиции дочь записывает для отца короткое сообщение с датой концерта. Он слушает его после смены и тут же отвечает."],
        "en": ["A voice on the way home", "After rehearsal, the daughter records a short message for her father with the concert date. He listens after work and replies straight away."],
        "zh-Hans": ["回家路上的语音", "排练结束后，女儿给爸爸留了条语音，告诉他音乐会的日期。爸爸下班一听到就回了消息。"],
        "ar": ["صوت في طريق العودة", "بعد البروفة تسجّل الابنة لأبيها رسالة قصيرة بموعد الحفل. يسمعها بعد انتهاء مناوبته ويردّ في الحال."]
      },
      {
        "id": "song",
        "parent": "recovery",
        "kind": "outcome",
        "ru": ["Песня к завтраку", "В субботу дочь играет за завтраком отрывок из новой песни. К следующей субботе отец разучивает на гитаре вторую партию."],
        "en": ["A song at breakfast", "At Saturday breakfast, the daughter plays part of a new song. By the following Saturday, her father has learned the second part on guitar."],
        "zh-Hans": ["早餐时的一首歌", "周六吃早饭时，女儿弹了一段新曲子。到了下个周六，爸爸已经用吉他练会了第二声部。"],
        "ar": ["أغنية على الفطور", "تعزف الابنة مقطعاً من أغنية جديدة على فطور السبت. وبحلول السبت التالي يكون الأب قد تعلّم عزف الجزء الثاني على الغيتار."]
      }
    ],
    "planet": [
      {
        "id": "cable",
        "parent": "analogy",
        "kind": "effect",
        "ru": ["Лишние метры кабеля", "В одной лаборатории антенну перенесли на другую крышу. Теперь от антенны до прибора сигнал идёт по более длинному кабелю."],
        "en": ["A longer cable", "One lab moved its antenna to a different rooftop. The signal now travels through a longer cable on its way to the instrument."],
        "zh-Hans": ["多出来的电缆", "一家实验室把天线移到另一座楼顶。信号从天线传到仪器要多走一段电缆。"],
        "ar": ["كابل أطول", "نقل أحد المختبرات هوائيّه إلى سطح مبنى آخر. تمرّ الإشارة الآن في كابل أطول حتى تصل إلى الجهاز."]
      },
      {
        "id": "calibration",
        "parent": "cable",
        "kind": "solution",
        "ru": ["Поправка на путь", "Лаборатория измеряет задержку в новом кабеле и вычитает её из времени приёма. Скачок на графике расхождений исчезает."],
        "en": ["Accounting for travel time", "The lab measures the delay in the new cable and subtracts it from the recorded arrival time. The jump in the comparison chart disappears."],
        "zh-Hans": ["扣除传输时间", "实验室测出新电缆带来的延迟，从记录的接收时刻中扣除这段时间。比对图上的突跳消失了。"],
        "ar": ["حساب زمن العبور", "يقيس المختبر التأخّر في الكابل الجديد ويطرحه من وقت الاستقبال المسجّل. تختفي القفزة من منحنى فروق التوقيت."]
      }
    ],
    "galaxy": [
      {
        "id": "orbitGain",
        "parent": "solution",
        "kind": "effect",
        "ru": ["Куда уходит вращение", "В модели изолированной пары часть углового момента вращения звезды переходит в орбитальное движение. Расстояние между звёздами немного растёт."],
        "en": ["From spin to orbit", "In a model of an isolated pair, some of the star’s spin angular momentum passes to the orbit. The stars move slightly farther apart."],
        "zh-Hans": ["从自转到公转", "在孤立双星模型中，一颗恒星的部分自转角动量转移到公转轨道上。两颗恒星之间的距离略有增加。"],
        "ar": ["من الدوران إلى المدار", "في نموذج لنجمين معزولين ينتقل جزء من الزخم الزاوي لدوران النجم حول نفسه إلى الحركة المدارية. تزداد المسافة بين النجمين قليلاً."]
      },
      {
        "id": "eclipseGap",
        "parent": "orbitGain",
        "kind": "outcome",
        "ru": ["От затмения до затмения", "Если эта пара видна с ребра орбиты, изменение заметно по затмениям. Между двумя затмениями одной и той же звезды проходит чуть больше времени."],
        "en": ["From eclipse to eclipse", "If the orbit is seen edge-on, the change shows up in the eclipses. Successive eclipses of the same star are slightly farther apart."],
        "zh-Hans": ["两次食之间", "从轨道侧面看这对双星，可以通过食现象发现变化。同一颗恒星连续两次被遮挡的时间间隔略有增加。"],
        "ar": ["بين كسوفين", "إذا شوهد المدار من حافّته، يظهر التغيّر في مواعيد الكسوف. يزداد الفاصل قليلاً بين كسوفين متتاليين للنجم نفسه."]
      }
    ]
  }
}
if(typeof module!=='undefined')module.exports=narratives
