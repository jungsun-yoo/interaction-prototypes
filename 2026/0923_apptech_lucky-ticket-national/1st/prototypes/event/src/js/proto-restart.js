/* proto-restart.js — [프로토타입 전용 · 실서비스에 옮기지 않음] 인덱스 옵션 '결과 상태'(result)를 바꾸면 화면을 처음부터 다시 시작 (Event A·B 공통)
   - 처음 값이 들어올 때(없음 → 값)는 다시 시작하지 않음: 인덱스가 화면을 불러온 직후 옵션을 넣어 주기 때문
   - QR 로 연 폰은 주소에 ?opt-result= 가 있으므로 그 값도 새 값으로 바꾼 뒤 다시 불러옴 (안 바꾸면 옛 값으로 열렸다가 또 바뀌어 반복됨)
   - common.js 다음에 불러옴 (protoOptions) */
(function () {
    if (!window.protoOptions) return;
    var current = protoOptions.get('result');

    window.addEventListener('proto-options', function (e) {
        var options = (e.detail && e.detail.options) || {};
        if (!('result' in options)) return;
        var next = options.result;
        var previous = current;
        current = next;
        if (previous === null || previous === next) return;

        var url = new URL(location.href);
        if (url.searchParams.has('opt-result')) url.searchParams.set('opt-result', next);
        location.replace(url.href);
    });
})();
