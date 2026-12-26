export interface SampleAsset {
  id: string;
  name: string;
  fileType: 'image/jpeg' | 'image/png' | 'image/svg+xml' | 'video/mp4';
  fileSize: number;
  previewUrl: string;
  mediaType: 'photo' | 'illustration' | 'vector' | 'video' | 'icon';
  description: string;
}

export const SAMPLE_ASSETS: SampleAsset[] = [
  {
    id: 'sample-1',
    name: 'modern_executive_team_meeting.jpg',
    fileType: 'image/jpeg',
    fileSize: 2450000,
    previewUrl: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1000&q=80',
    mediaType: 'photo',
    description: 'Diverse creative team collaborating in a bright modern glass office around a laptop.',
  },
  {
    id: 'sample-2',
    name: 'ai_neural_network_abstract_vector.png',
    fileType: 'image/png',
    fileSize: 1820000,
    previewUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80',
    mediaType: 'vector',
    description: 'Futuristic glowing 3D liquid gradient mesh background with digital data particles.',
  },
  {
    id: 'sample-3',
    name: 'minimalist_nordic_workspace.jpg',
    fileType: 'image/jpeg',
    fileSize: 3100000,
    previewUrl: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1000&q=80',
    mediaType: 'photo',
    description: 'Clean aesthetic desktop setup with coffee cup, open notebook, and laptop on wooden desk.',
  },
  {
    id: 'sample-4',
    name: 'fintech_mobile_banking_3d_icon.png',
    fileType: 'image/png',
    fileSize: 1200000,
    previewUrl: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=1000&q=80',
    mediaType: 'illustration',
    description: 'Claymorphism 3D render of credit card, gold coins, and smartphone interface.',
  },
  {
    id: 'sample-5',
    name: 'aerial_drone_sunset_mountain_landscape.jpg',
    fileType: 'image/jpeg',
    fileSize: 4200000,
    previewUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=80',
    mediaType: 'photo',
    description: 'Breathtaking golden hour mountain range aerial panorama with misty valley.',
  },
];
