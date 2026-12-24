import type { Meta, StoryObj } from '@storybook/react';

import { Skeleton, SkeletonList } from './Skeleton';

const meta: Meta<typeof Skeleton> = {
  title: 'Components/Skeleton',
  component: Skeleton,
};

export default meta;

type Story = StoryObj<typeof Skeleton>;

export const ConsistentAnimation: Story = {
  render: () => (
    <div className="space-y-4 p-6">
      <p className="text-sm text-gray-500">
        All skeletons below share the same animation duration token so they pulse in sync.
      </p>
      <Skeleton className="h-6 w-48" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
      <div className="grid grid-cols-3 gap-4">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
      <div className="border-t pt-4">
        <SkeletonList rows={3} />
      </div>
    </div>
  ),
};
