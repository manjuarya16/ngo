import app from '@src/app';
import { startSubscriptionWorker } from '@src/services/subscriptionWorkerService';

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startSubscriptionWorker();
});