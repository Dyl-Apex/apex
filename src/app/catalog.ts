import { Brain, TramFront, Truck, Wrench } from 'lucide-react'

export const apps = [
  { name: 'Apex Shop', path: '/shop', icon: Wrench, description: 'Work orders and repair follow-up.' },
  { name: 'Apex Rail', path: '/rail', icon: TramFront, description: 'Reefer readings and equipment alerts.' },
  { name: 'Apex OTR', path: '/otr', icon: Truck, description: 'Roadside incidents, dispatch and follow-up.' },
  { name: 'Apex AI', path: '/ai', icon: Brain, description: 'Operational summaries and shift briefs.' },
] as const
