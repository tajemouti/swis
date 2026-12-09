import { Request, Response } from 'express';
import { fuelLogsService } from './fuel-logs.service';

export const fuelLogsController = {
  async list(req: Request, res: Response) {
    const result = await fuelLogsService.list(req.query as never);
    res.status(200).json({ success: true, data: result.data, meta: result.meta });
  },

  async create(req: Request, res: Response) {
    const log = await fuelLogsService.create(req.body);
    res.status(201).json({ success: true, data: log });
  },
};
