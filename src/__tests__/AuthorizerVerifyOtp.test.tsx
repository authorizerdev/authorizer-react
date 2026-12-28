import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import { AuthorizerVerifyOtp } from '../components/AuthorizerVerifyOtp';

const { authorizerRef, setAuthData } = vi.hoisted(() => ({
  authorizerRef: {
    verifyOtp: vi.fn(),
    resendOtp: vi.fn(),
    loginWithPasskey: vi.fn(),
  },
  setAuthData: vi.fn(),
}));

vi.mock('@authorizerdev/authorizer-js', () => ({
  isWebauthnSupported: () => true,
}));
vi.mock('../contexts/AuthorizerContext', () => ({
  useAuthorizer: () => ({ authorizerRef, config: {}, setAuthData }),
}));

const loggedIn = { access_token: 'token', user: { id: '1' } };
const input = () => screen.getByLabelText(/OTP/) as HTMLInputElement;

const submit = (otp: string) => {
  fireEvent.change(input(), { target: { value: otp } });
  fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
};

describe('AuthorizerVerifyOtp', () => {
  beforeEach(() => vi.resetAllMocks());

  it('completes the login when the server issues a token', async () => {
    const onLogin = vi.fn();
    authorizerRef.verifyOtp.mockResolvedValue({ data: loggedIn, errors: [] });
    render(<AuthorizerVerifyOtp email="a@b.c" hasCodeFactor onLogin={onLogin} />);
    submit('111111');
    await waitFor(() => expect(onLogin).toHaveBeenCalledWith(loggedIn));
    expect(setAuthData).toHaveBeenCalledTimes(1);
  });

  it('asks for the authenticator code when the login still owes it', async () => {
    const onLogin = vi.fn();
    authorizerRef.verifyOtp.mockResolvedValueOnce({
      data: {
        message: 'Proceed to mfa verification',
        should_show_totp_screen: true,
      },
      errors: [],
    });
    render(
      <AuthorizerVerifyOtp email="a@b.c" hasCodeFactor hasSmsOtp onLogin={onLogin} />
    );
    submit('111111');
    await screen.findByText(/one more step/i);
    expect(onLogin).not.toHaveBeenCalled();
    expect(setAuthData).not.toHaveBeenCalled();
    expect(input().value).toBe('');

    authorizerRef.verifyOtp.mockResolvedValueOnce({ data: loggedIn, errors: [] });
    submit('222222');
    await waitFor(() => expect(onLogin).toHaveBeenCalledWith(loggedIn));
    expect(authorizerRef.verifyOtp).toHaveBeenLastCalledWith(
      expect.objectContaining({ otp: '222222', is_totp: true })
    );
  });

  it('switches from an authenticator code to a mailed code', async () => {
    authorizerRef.verifyOtp.mockResolvedValue({
      data: { should_show_email_otp_screen: true },
      errors: [],
    });
    render(<AuthorizerVerifyOtp email="a@b.c" is_totp hasCodeFactor />);
    submit('111111');
    await screen.findByText(/one more step/i);
    submit('222222');
    await waitFor(() =>
      expect(authorizerRef.verifyOtp).toHaveBeenLastCalledWith(
        expect.objectContaining({ otp: '222222', is_totp: false })
      )
    );
  });

  it('offers only the passkey when that is all the login owes', async () => {
    authorizerRef.verifyOtp.mockResolvedValue({
      data: { should_offer_webauthn_mfa_verify: true },
      errors: [],
    });
    render(<AuthorizerVerifyOtp email="a@b.c" hasCodeFactor />);
    submit('111111');
    await screen.findByRole('button', { name: /passkey/i });
    expect(screen.queryByRole('button', { name: 'Submit' })).toBeNull();
    expect(setAuthData).not.toHaveBeenCalled();
  });

  it('never treats a reply without a token as a login', async () => {
    const onLogin = vi.fn();
    authorizerRef.verifyOtp.mockResolvedValue({
      data: { message: 'Something else is needed' },
      errors: [],
    });
    render(<AuthorizerVerifyOtp email="a@b.c" hasCodeFactor onLogin={onLogin} />);
    submit('111111');
    await screen.findByText('Something else is needed');
    expect(onLogin).not.toHaveBeenCalled();
    expect(setAuthData).not.toHaveBeenCalled();
  });

  it('shows the locked screen for a locked account', async () => {
    authorizerRef.verifyOtp.mockResolvedValue({
      data: undefined,
      errors: [
        {
          code: 'FAILED_PRECONDITION',
          message:
            "your account's multi-factor authentication is locked; contact your administrator to regain access",
        },
      ],
    });
    render(<AuthorizerVerifyOtp email="a@b.c" hasCodeFactor />);
    submit('111111');
    await screen.findByText(/Contact your administrator/);
    expect(screen.queryByRole('button', { name: 'Submit' })).toBeNull();
  });

  it('does not report a resent code as a login', async () => {
    const onLogin = vi.fn();
    authorizerRef.resendOtp.mockResolvedValue({
      data: { message: 'OTP has been sent' },
      errors: [],
    });
    render(
      <AuthorizerVerifyOtp email="a@b.c" hasCodeFactor setView={vi.fn()} onLogin={onLogin} />
    );
    fireEvent.click(screen.getByText('Resend OTP'));
    await screen.findByText('OTP has been sent');
    expect(onLogin).not.toHaveBeenCalled();
  });
});
