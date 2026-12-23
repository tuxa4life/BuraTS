// All user-facing client strings live here, keyed identically across languages.
// `en` is the source of truth: its keys define TranslationKey, and every other
// language is typed as Record<TranslationKey, string> so a missing or misspelt
// key is a compile error rather than a silent English fallback at runtime.
//
// Interpolation: put {placeholders} in a string and pass matching params to t(),
// e.g. t('lobby.teamHint', { count: 4 }). Georgian marks the role of a name with
// a case ending that depends on the name itself, so ka strings keep names in
// their plain form, usually after a colon, instead of gluing endings on.

export type Lang = 'en' | 'ka'

export const LANGUAGES: { code: Lang; label: string }[] = [
    { code: 'en', label: 'EN' },
    { code: 'ka', label: 'ქარ' },
]

const en = {
    // App / connection
    'app.connecting.title': 'Connecting to the server…',
    'app.connecting.message': 'The server may be waking up — the first connection can take a minute or two. Hang tight.',
    'app.down.title': "Can't reach the server",
    'app.down.message': "The server appears to be down. Refresh the page to try again — if that doesn't help, come back a bit later.",
    'app.down.action': 'Refresh page',
    'app.reconnecting': 'Connection lost. Reconnecting…',

    // Login
    'login.subtitle': 'Four players, two teams, five cards. Sign in to take your seat.',
    'login.error': 'Sign-in did not work. Please try again.',
    'login.name': 'Your name',
    'login.play': 'Play',

    // Common
    'common.loading': 'Loading…',
    'common.close': 'Close',
    'common.backToHome': 'Back to home',

    // Home
    'home.logOut': 'Log out',
    'home.newTable': 'Start a new table',
    'home.roomIdLabel': 'Table name',
    'home.roomIdHint': 'Leave it empty and we will pick one.',
    'home.createRoom': 'Create table',
    'home.yourGames': 'Your games',
    'home.inProgress': 'In progress',
    'home.inLobby': 'In lobby',
    'home.rejoin': 'Rejoin',
    'home.openTables': 'Open tables',
    'home.joinRoom': 'Join',
    'home.seats': 'Seats taken: {count} of 4',
    'home.noRooms': 'No open tables right now. Create one and send the link to three friends.',

    // Lobby
    'lobby.joining.title': 'Joining room…',
    'lobby.joining.message': 'Pulling up a chair at the table.',
    'lobby.notFound.title': 'Room not found',
    'lobby.notFound.message': 'This room may have been closed, or the link is no longer valid.',
    'lobby.cannotCopy': 'Could not copy the link',
    'lobby.host': 'Host',
    'lobby.you': 'You',
    'lobby.emptySlot': 'Empty seat',
    'lobby.joinTeam': 'Switch to {team}',
    'lobby.invite': 'Send this link to your friends. They sign in and land at this table.',
    'lobby.share': 'Share link',
    'lobby.copied': 'Link copied',
    'lobby.copy': 'Copy link',
    'lobby.team1': 'Team 1',
    'lobby.team2': 'Team 2',
    'lobby.needPlayers': 'Players at the table: {count} of 4',
    'lobby.needTeams': 'Everyone is here. Each team needs two players.',
    'lobby.waitingHost': 'Waiting for {name} to start the game',
    'lobby.startGame': 'Start game',
    'lobby.leaveRoom': 'Leave table',

    // Game
    'game.youWon': 'You won the game',
    'game.youLost': 'You lost the game',
    'game.rematch': 'Rematch',
    'game.joining.title': 'Joining game…',
    'game.joining.message': 'Getting you back to the table.',
    'game.notFound.title': 'Game not found',
    'game.notFound.message': 'This game may have already ended, or the link is no longer valid.',
    'game.us': 'Us',
    'game.them': 'Them',
    'game.stake': 'Stake: ×{stake}',
    'game.trump': 'Trump: {card}. Cards left in the deck: {count}',
    'game.trumpOnly': 'Trump suit: {suit}. The deck is empty',
    'game.cardsInHand': 'Cards in hand: {count}',
    'game.play': 'Play',
    'game.bura': 'Bura!',
    'game.yourTurn': 'Your turn',
    'game.yourAnswer': 'Your answer?',
    'game.hintLead': 'One suit only',
    'game.hintFollow': 'Cards to play: {count}',
    'game.turnOf': '{name} is playing',
    'game.youTake': 'You take it',
    'game.takes': '{name} takes it',
    'game.partnerTakes': '{name} takes it for you',
    'game.daviOffer': '{name} offers {word}',
    'game.daviStakes': 'Accept to play for {next}. Decline and they score {now}.',
    'game.accept': 'Accept',
    'game.decline': 'Decline',
    'game.waitingResponse': 'Waiting for {name} to answer {word}',
    'game.roundWon': 'Your team wins the round',
    'game.roundLost': 'They win the round',
    'game.roundDraw': 'The round is a draw',
    'game.tally': 'Card points: {us} to {them}',
    'game.declined': '{name} declined',
    'game.scored': '+{stake}',
    'game.menu': 'Menu',
    'game.sound': 'Sound',
    'game.vibration': 'Vibration',
    'game.fullscreen': 'Full screen',
    'game.language': 'Language',
    'game.cardOrder': 'Cards, strongest first',
    'game.cardOrderNote': 'The small number is what the card is worth when your team takes it.',
    'game.stepAway': 'Step away',
    'game.stepAwayDesc': 'Keeps your seat. The game pauses, and you can rejoin from the menu within two minutes.',
    'game.quitGame': 'Quit game',
    'game.quitDesc': 'Ends the game for all four players right away.',
    'game.quitConfirm': 'Yes, end it for everyone',
    'game.cancel': 'Cancel',
    'game.paused': 'Game paused',
    'game.waitingReconnect': 'Waiting for {names} to come back',
    'game.aPlayer': 'a player',
    'game.pauseNote': 'If they do not return in time, the game ends for everyone.',

    // Suits, used in screen reader labels
    'suit.spades': 'spades',
    'suit.hearts': 'hearts',
    'suit.clubs': 'clubs',
    'suit.diamonds': 'diamonds',

    // Chat
    'chat.title': 'Chat',
    'chat.open': 'Open chat',
    'chat.close': 'Close chat',
    'chat.send': 'Send message',
    'chat.empty': 'No messages yet. New ones also pop up next to the player who wrote them.',
    'chat.placeholder': 'Type a message…',

    // Toast (transient validation errors)
    'toast.signInRequired': 'You must be signed in',
    'toast.sameCardCount': 'You must play the same number of cards',
    'toast.sameSuit': 'You must play cards of the same suit',
    'toast.roomGone': 'This table no longer exists',
    'toast.roomFull': 'This table is already full',
    'toast.seatedElsewhere': 'You are still in a game at {table}. Rejoin or quit it first.',
    'toast.gameEnded': 'The game was ended',
}

export type TranslationKey = keyof typeof en

const ka: Record<TranslationKey, string> = {
    // App / connection
    'app.connecting.title': 'სერვერთან დაკავშირება…',
    'app.connecting.message': 'სერვერი შესაძლოა იღვიძებს — პირველი დაკავშირება შეიძლება ერთ-ორ წუთს გასტანოს. მოითმინეთ.',
    'app.down.title': 'სერვერთან დაკავშირება ვერ ხერხდება',
    'app.down.message': 'სერვერი როგორც ჩანს გათიშულია. ხელახლა საცდელად განაახლეთ გვერდი — თუ ეს არ დაეხმარა, ცოტა ხანში დაბრუნდით.',
    'app.down.action': 'გვერდის განახლება',
    'app.reconnecting': 'კავშირი გაწყდა. ვუკავშირდებით ხელახლა…',

    // Login
    'login.subtitle': 'ოთხი მოთამაშე, ორი გუნდი, ხუთი კარტი. შედით და დაიკავეთ ადგილი.',
    'login.error': 'შესვლა ვერ მოხერხდა. სცადეთ ხელახლა.',
    'login.name': 'თქვენი სახელი',
    'login.play': 'თამაში',

    // Common
    'common.loading': 'იტვირთება…',
    'common.close': 'დახურვა',
    'common.backToHome': 'მთავარ გვერდზე',

    // Home
    'home.logOut': 'გასვლა',
    'home.newTable': 'ახალი მაგიდა',
    'home.roomIdLabel': 'მაგიდის სახელი',
    'home.roomIdHint': 'თუ ცარიელს დატოვებთ, სახელს ჩვენ შევარჩევთ.',
    'home.createRoom': 'მაგიდის შექმნა',
    'home.yourGames': 'თქვენი თამაშები',
    'home.inProgress': 'მიმდინარეობს',
    'home.inLobby': 'ლობიში',
    'home.rejoin': 'დაბრუნება',
    'home.openTables': 'ღია მაგიდები',
    'home.joinRoom': 'შესვლა',
    'home.seats': 'დაკავებული ადგილები: {count} / 4',
    'home.noRooms': 'ღია მაგიდა ახლა არ არის. შექმენით და ბმული სამ მეგობარს გაუგზავნეთ.',

    // Lobby
    'lobby.joining.title': 'ოთახში შესვლა…',
    'lobby.joining.message': 'მაგიდასთან ადგილს გიმზადებთ.',
    'lobby.notFound.title': 'ოთახი ვერ მოიძებნა',
    'lobby.notFound.message': 'ეს ოთახი შესაძლოა დაიხურა, ან ბმული აღარ მოქმედებს.',
    'lobby.cannotCopy': 'ბმულის კოპირება ვერ მოხერხდა',
    'lobby.host': 'მასპინძელი',
    'lobby.you': 'თქვენ',
    'lobby.emptySlot': 'ცარიელი ადგილი',
    'lobby.joinTeam': 'გადასვლა: {team}',
    'lobby.invite': 'გაუგზავნეთ ბმული მეგობრებს. შესვლის შემდეგ პირდაპირ ამ მაგიდასთან მოხვდებიან.',
    'lobby.share': 'ბმულის გაზიარება',
    'lobby.copied': 'ბმული დაკოპირდა',
    'lobby.copy': 'ბმულის კოპირება',
    'lobby.team1': 'გუნდი 1',
    'lobby.team2': 'გუნდი 2',
    'lobby.needPlayers': 'მოთამაშეები მაგიდასთან: {count} / 4',
    'lobby.needTeams': 'ყველა აქ არის. თითო გუნდში ორი მოთამაშე უნდა იყოს.',
    'lobby.waitingHost': 'თამაშის დაწყებას ველოდებით. მასპინძელი: {name}',
    'lobby.startGame': 'თამაშის დაწყება',
    'lobby.leaveRoom': 'მაგიდიდან გასვლა',

    // Game
    'game.youWon': 'თქვენ მოიგეთ თამაში',
    'game.youLost': 'თქვენ წააგეთ თამაში',
    'game.rematch': 'რევანში',
    'game.joining.title': 'თამაშში შესვლა…',
    'game.joining.message': 'მაგიდასთან გაბრუნებთ.',
    'game.notFound.title': 'თამაში ვერ მოიძებნა',
    'game.notFound.message': 'ეს თამაში შესაძლოა უკვე დასრულდა, ან ბმული აღარ მოქმედებს.',
    'game.us': 'ჩვენ',
    'game.them': 'ისინი',
    'game.stake': 'ფსონი: ×{stake}',
    'game.trump': 'კოზირი: {card}. დასტაში დარჩენილი კარტი: {count}',
    'game.trumpOnly': 'კოზირი: {suit}. დასტა ცარიელია',
    'game.cardsInHand': 'კარტი ხელში: {count}',
    'game.play': 'დადება',
    'game.bura': 'ბურა!',
    'game.yourTurn': 'თქვენი სვლაა',
    'game.yourAnswer': 'რას იტყვით?',
    'game.hintLead': 'ერთი მასტი',
    'game.hintFollow': 'დადეთ {count} კარტი',
    'game.turnOf': 'სვლა: {name}',
    'game.youTake': 'თქვენ მიგაქვთ',
    'game.takes': 'ხელი წაიღო: {name}',
    'game.partnerTakes': 'ხელი წაიღო: {name}',
    'game.daviOffer': '{name}: {word}',
    'game.daviStakes': 'თანხმობა: თამაში {next} ქულაზე. უარი: ისინი იღებენ {now} ქულას.',
    'game.accept': 'თანხმობა',
    'game.decline': 'უარი',
    'game.waitingResponse': '{word}: პასუხს ველოდებით. {name}',
    'game.roundWon': 'რაუნდი თქვენმა გუნდმა მოიგო',
    'game.roundLost': 'რაუნდი მოწინააღმდეგემ მოიგო',
    'game.roundDraw': 'რაუნდი ფრედ დასრულდა',
    'game.tally': 'კარტის ქულები: {us} – {them}',
    'game.declined': 'უარი თქვა: {name}',
    'game.scored': '+{stake}',
    'game.menu': 'მენიუ',
    'game.sound': 'ხმა',
    'game.vibration': 'ვიბრაცია',
    'game.fullscreen': 'სრული ეკრანი',
    'game.language': 'ენა',
    'game.cardOrder': 'კარტი, უძლიერესიდან',
    'game.cardOrderNote': 'პატარა რიცხვი არის ქულა, რომელსაც კარტი აძლევს გუნდს.',
    'game.stepAway': 'დროებით გასვლა',
    'game.stepAwayDesc': 'ადგილი გრჩებათ. თამაში ჩერდება და მენიუდან დაბრუნება ორი წუთის განმავლობაში შეგიძლიათ.',
    'game.quitGame': 'თამაშის დატოვება',
    'game.quitDesc': 'თამაში მაშინვე სრულდება ოთხივე მოთამაშისთვის.',
    'game.quitConfirm': 'დიახ, დასრულდეს ყველასთვის',
    'game.cancel': 'გაუქმება',
    'game.paused': 'თამაში შეჩერებულია',
    'game.waitingReconnect': 'ველოდებით: {names}',
    'game.aPlayer': 'მოთამაშე',
    'game.pauseNote': 'თუ დროულად ვერ დაბრუნდა, თამაში ყველასთვის დასრულდება.',

    // Suits, used in screen reader labels
    'suit.spades': 'ყვავი',
    'suit.hearts': 'გული',
    'suit.clubs': 'ჯვარი',
    'suit.diamonds': 'აგური',

    // Chat
    'chat.title': 'ჩატი',
    'chat.open': 'ჩატის გახსნა',
    'chat.close': 'ჩატის დახურვა',
    'chat.send': 'გაგზავნა',
    'chat.empty': 'ჯერ შეტყობინებები არ არის. ახალი შეტყობინება მის ავტორთანაც გამოჩნდება.',
    'chat.placeholder': 'დაწერეთ შეტყობინება…',

    // Toast (transient validation errors)
    'toast.signInRequired': 'ჯერ უნდა შეხვიდეთ სისტემაში',
    'toast.sameCardCount': 'უნდა ითამაშოთ იმავე რაოდენობის კარტი',
    'toast.sameSuit': 'უნდა ითამაშოთ ერთი მასტის კარტები',
    'toast.roomGone': 'ეს მაგიდა აღარ არსებობს',
    'toast.roomFull': 'ეს მაგიდა უკვე სავსეა',
    'toast.seatedElsewhere': 'თქვენ ჯერ კიდევ თამაშობთ მაგიდაზე {table}. ჯერ დაუბრუნდით ან დატოვეთ.',
    'toast.gameEnded': 'თამაში შეწყდა',
}

export const translations: Record<Lang, Record<TranslationKey, string>> = { en, ka }

// Old Persian counting words used for the davi (doubling) levels, 2 to 11.
const DAVI_WORDS: Record<Lang, string[]> = {
    en: ['davi', 'se', 'chari', 'panji', 'shashi', 'hafti', 'hashti', 'noi', 'dahi', 'yazdahi'],
    ka: ['დავი', 'სე', 'ჩარი', 'ფანჯი', 'შაში', 'ჰაფთი', 'ჰაშთი', 'ნოი', 'დაჰი', 'იაზდაჰი'],
}

export const daviWord = (lang: Lang, level: number): string => DAVI_WORDS[lang][level - 2] ?? String(level)
