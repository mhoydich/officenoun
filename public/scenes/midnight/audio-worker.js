import { renderAudio } from './audio.js';
self.onmessage = ({ data }) => {
  try {
    const { left, right } = renderAudio(data.rate, data.start, data.duration);
    self.postMessage({ ...data, left, right }, [left.buffer, right.buffer]);
  } catch (error) { self.postMessage({ id: data.id, error: error.message }); }
};
