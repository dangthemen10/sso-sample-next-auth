Hãy implement giúp tôi tính năng login with google sample, mục đích là xác thực tính khả thi của việc triển khai sử dụng next auth để login sso trên FE, còn việc lưu session và xác thực user thì triển khai dưới BE và Redis ( kiểu stateful).

Tôi muốn sử dụng techstack như sau để triển khai:

* FrontEnd sử dụng Nextjs version 16 app route, sử dụng next auth để implement login sso. (sử dụng proxy mới nhất của version 16 nếu có, không phải middleware)

* Triển Khai bằng docker, docker compose mysql, fontend, backend, redis. 
* Backend sử dụng spring boot. 
* Triển khai mysql gồm các table cơ bản để có thể triển khai login sso và xác thực user cơ bản với các seed data.
* Tại FE triển khai các giao diện: Login page (phía trên là login thường hiện tại chưa cần triển khai login chỉ cần giao diện, button login with google, button login với microsoft chưa cần triển khai logic), Home page (gồm các thông tin scope của user như username, email, id,...).

Tôi muốn luồng xử lý như sau:

* Khi user access page, sẽ gọi api backend (GET) kiểm tra lấy session từ redis và check thông tin user có tồn tại trong DB không?, nếu các thông tin đều hợp lệ thì cho access page. Còn không thì đá về page login.
* Trong trường hợp chưa login. Khi user bấm login với Google. Thì sử dụng next auth để thực hiện luồng đăng nhập trên nextjs, sau khi thành công lúc này Google trả về các thông tin id token thì gọi sang api (POST) BE spring boot gửi kèm các thông tin này để cho BE thực hiện kiểm tra thông tin user trong DB xem có tồn tại không, nếu tồn tại thì lưu session vào redis. Nếu không thì xử lý lỗi thích hợp.
* Tất cả thành công với backend thì tạo session gắn vào cookie trên browser và mới cho access page.
Lưu ý: API post hiện tại nếu truyền như vậy mà không có cơ chế gì bảo mật nếu một người nào đó biết endpoint và thông tin user có thể tấn công tạo session giải mạo với mục đích xấu, nên có chế gì đó để bảo vệ api post an toàn.