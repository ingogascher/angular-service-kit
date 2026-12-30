/** How the app gets to the home screen here: by hand on an iPhone, by a question of the browser on Android. */
export type InstallWay = 'iphone' | 'android';

// Every other browser of these devices, also one built on Safari or Chrome, adds a name of its own.
const SAFARI_ON_IPHONE =
  /^Mozilla\/5\.0 \(iPhone;[^)]*\) AppleWebKit\/\S+ \(KHTML, like Gecko\) Version\/\S+ Mobile\/\S+ Safari\/\S+$/u;
const CHROME_ON_ANDROID =
  /^Mozilla\/5\.0 \(Linux; Android [^)]*\) AppleWebKit\/\S+ \(KHTML, like Gecko\) Chrome\/\S+ (?:Mobile )?Safari\/\S+$/u;

/** The way of the browser with this user agent; nothing when it has none, or one the app cannot explain. */
export function installWayOf(userAgent: string): InstallWay | undefined {
  if (SAFARI_ON_IPHONE.test(userAgent)) {
    return 'iphone';
  }
  return CHROME_ON_ANDROID.test(userAgent) ? 'android' : undefined;
}
