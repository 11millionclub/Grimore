import { Redirect } from 'expo-router';

/** Me is part of the Grimoire hub now; old links land there. */
export default function Me() {
  return <Redirect href="/" />;
}
