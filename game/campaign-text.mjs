// Dialogue bridge. Long-form story lives in campaign-content.mjs.
import {lines} from './campaign-content.mjs';
export const actorLookup=(key,profile)=>lines(key,profile);
export const storyFallback={
 smith:['Đem quặng tìm được trong Hang Keng tới đây. Rèn xong, thanh đao sẽ khỏe hơn ngay.'],
 crypt:['Đây là Hậu Lăng. Xuống qua cổ thềm, tránh tiếng chuông gọi nhầm tên mình.'],
 echo:['Vết khắc cũ có ba đoạn. Đọc đủ để hiểu đường Cửa Văn.'],
 choice:['Nếu trả chuông, cửa đá sẽ nhớ lại đường về. Nếu giữ, chính em mang lấy dư âm của nó.'],
 oath:['Lời thề đã hiện trên mặt gương. Lối xuống Giếng Triều đã mở.'],
};
