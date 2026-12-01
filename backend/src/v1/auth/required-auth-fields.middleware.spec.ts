import { describe, expect, it, jest } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { RequiredAuthFieldsMiddleware } from './required-auth-fields.middleware';

// The empty-box check in front of log in, sign up and the team's sign-in
// (2026-11-28). Pretend requests: Supabase Auth is never reached.

const NEXT = 'let through';
function send(address: string, body: unknown) {
  const next = jest.fn();
  try {
    new RequiredAuthFieldsMiddleware().use({ originalUrl: address, body } as Request, {} as Response, next);
  } catch (error) {
    return (error as BadRequestException).getResponse() as { code: string; message: string };
  }
  return next.mock.calls.length === 1 ? NEXT : 'neither';
}

const LOGIN = '/v1/auth/login';
const SIGNUP = '/v1/auth/signup';
const whole = { display_name: 'Niño', email: 'nino@example.test', password: 'x', traveler_type: 'local' };

describe('RequiredAuthFieldsMiddleware', () => {
  it.each([LOGIN, '/v1/admin/login', SIGNUP])('%s lets a filled-in form through', (address) => {
    expect(send(address, whole)).toBe(NEXT);
  });

  it.each([
    ['nothing', undefined],
    ['text instead of an object', 'email=x'],
    ['an empty email', { ...whole, email: '   ' }],
    ['a number as the email', { ...whole, email: 5 }],
  ])('log in with %s asks for the email', (_what, body) => {
    expect(send(LOGIN, body)).toMatchObject({ code: 'email_required', message: 'Please enter your email address.' });
  });

  it('a password of only spaces is not empty', () => {
    expect(send(LOGIN, { ...whole, password: '   ' })).toBe(NEXT);
    expect(send(LOGIN, { ...whole, password: '' })).toMatchObject({ code: 'password_required' });
  });

  it('sign up reports its first empty box, in the order of the form', () => {
    expect(send(SIGNUP, {})).toMatchObject({ code: 'display_name_required' });
    expect(send(SIGNUP, { ...whole, traveler_type: '' })).toMatchObject({ code: 'traveler_type_required' });
    expect(send(SIGNUP, { ...whole, password: '' })).toMatchObject({ code: 'new_password_required' });
  });

  it.each([`${SIGNUP}/`, `${SIGNUP}?next=/`])('reads %s as sign up', (address) => {
    expect(send(address, {})).toMatchObject({ code: 'display_name_required' });
  });

  it('never repeats the password', () => {
    expect(JSON.stringify(send(LOGIN, { email: '', password: 'top secret' }))).not.toContain('top secret');
  });
});
