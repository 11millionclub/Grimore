import { Redirect } from 'expo-router';

/** Themes live in Customize now (V2 spec, section 2); old links land there. */
export default function AppTheme() {
  return <Redirect href={{ pathname: '/corner/edit', params: { tab: 'theme' } }} />;
}
