import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    username: string;
    email: string;
    role: 'user' | 'admin' | 'super-admin';
    isPremium: boolean;
  };
}

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_key';

export const generateToken = (userId: string, userData: any): string => {
  return jwt.sign(
    {
      id: userId,
      username: userData.username,
      email: userData.email,
      role: userData.role,
      isPremium: userData.isPremium,
    },
    JWT_SECRET as string,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' } as any
  );
};

export const authMiddleware = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    res.status(401).json({ error: 'No token provided' });
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET as string) as any;
    req.user = decoded as AuthRequest['user'];
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
};

export const roleMiddleware = (...allowedRoles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res
        .status(403)
        .json({
          error: 'Insufficient permissions',
          required: allowedRoles,
          current: req.user.role,
        });
      return;
    }

    next();
  };
};

export const premiumMiddleware = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }

  if (!req.user.isPremium) {
    res
      .status(403)
      .json({
        error: 'Premium feature',
        message: 'This feature requires premium access',
      });
    return;
  }

  next();
};
