import { IPaymentGateway } from './types.js';
import { ZiniPayGateway } from './zinipayGateway.js';

class PaymentGatewayManager {
  private gateways: Map<string, IPaymentGateway> = new Map();

  constructor() {
    this.registerGateway(new ZiniPayGateway());
  }

  registerGateway(gateway: IPaymentGateway) {
    this.gateways.set(gateway.id.toLowerCase(), gateway);
    console.log(`[GatewayManager] Registered payment gateway: ${gateway.id} (${gateway.name})`);
  }

  getGateway(id: string): IPaymentGateway | undefined {
    if (!id) return undefined;
    return this.gateways.get(id.toLowerCase());
  }

  listGateways(): Array<{ id: string; name: string; isConfigured: boolean }> {
    return Array.from(this.gateways.values()).map((g) => ({
      id: g.id,
      name: g.name,
      isConfigured: g.isConfigured(),
    }));
  }
}

export const paymentGatewayManager = new PaymentGatewayManager();
