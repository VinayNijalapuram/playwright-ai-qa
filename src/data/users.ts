/** Public SauceDemo accounts. The password is printed on the login page. */
const password = 'secret_sauce';

export const users = {
  standard: { username: 'standard_user', password },
  lockedOut: { username: 'locked_out_user', password },
  problem: { username: 'problem_user', password },
  error: { username: 'error_user', password },
} as const;

export const invalidLogins = [
  {
    name: 'an unknown username',
    username: 'not_a_user',
    password,
    error: 'Username and password do not match any user in this service',
  },
  {
    name: 'a wrong password',
    username: users.standard.username,
    password: 'not-the-password',
    error: 'Username and password do not match any user in this service',
  },
  {
    name: 'a blank username',
    username: '',
    password,
    error: 'Username is required',
  },
  {
    name: 'a blank password',
    username: users.standard.username,
    password: '',
    error: 'Password is required',
  },
] as const;
