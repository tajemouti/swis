import { Request, Response } from 'express';
import { maintenanceService } from './maintenance.service';

export const maintenanceController = {
  async list(req: Request, res: Response) {
    const result = await maintenanceService.list(req.query as never);
    res.status(200).json({ success: true, data: result.data, meta: result.meta });
  },

  async getById(req: Request, res: Response) {
    const record = await maintenanceService.getById(req.params.id);
    res.status(200).json({ success: true, data: record });
  },

  async create(req: Request, res: Response) {
    const record = await maintenanceService.create(req.body);
    res.status(201).json({ success: true, data: record });
  },

  async updateStatus(req: Request, res: Response) {
    const record = await maintenanceService.updateStatus(req.params.id, req.body);
    res.status(200).json({ success: true, data: record });
  },

  async listTypes(_req: Request, res: Response) {
    const types = await maintenanceService.listTypes();
    res.status(200).json({ success: true, data: types });
  },

  async createType(req: Request, res: Response) {
    const type = await maintenanceService.createType(req.body);
    res.status(201).json({ success: true, data: type });
  },
};
