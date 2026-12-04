import Image from 'next/image';
import styles from './SiteFooter.module.css';

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <Image className={styles.logoLight} src="/brand/touchline-lockup-full-color.svg" alt="TOUCHLINE" width={144} height={23} />
        <Image className={styles.logoDark} src="/brand/touchline-lockup-reversed.svg" alt="TOUCHLINE" width={144} height={23} />
        <span>Competition coverage for departmental football.</span>
      </div>
    </footer>
  );
}
