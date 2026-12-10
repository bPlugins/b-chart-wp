/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/******/ 	var __webpack_modules__ = ({

/***/ "./src/admin/shortcode/post.scss":
/*!***************************************!*\
  !*** ./src/admin/shortcode/post.scss ***!
  \***************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

__webpack_require__.r(__webpack_exports__);
// extracted by mini-css-extract-plugin


/***/ })

/******/ 	});
/************************************************************************/
/******/ 	// The module cache
/******/ 	var __webpack_module_cache__ = {};
/******/ 	
/******/ 	// The require function
/******/ 	function __webpack_require__(moduleId) {
/******/ 		// Check if module is in cache
/******/ 		var cachedModule = __webpack_module_cache__[moduleId];
/******/ 		if (cachedModule !== undefined) {
/******/ 			return cachedModule.exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		var module = __webpack_module_cache__[moduleId] = {
/******/ 			// no module.id needed
/******/ 			// no module.loaded needed
/******/ 			exports: {}
/******/ 		};
/******/ 	
/******/ 		// Execute the module function
/******/ 		__webpack_modules__[moduleId](module, module.exports, __webpack_require__);
/******/ 	
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/ 	
/************************************************************************/
/******/ 	/* webpack/runtime/make namespace object */
/******/ 	(() => {
/******/ 		// define __esModule on exports
/******/ 		__webpack_require__.r = (exports) => {
/******/ 			if(typeof Symbol !== 'undefined' && Symbol.toStringTag) {
/******/ 				Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
/******/ 			}
/******/ 			Object.defineProperty(exports, '__esModule', { value: true });
/******/ 		};
/******/ 	})();
/******/ 	
/************************************************************************/
var __webpack_exports__ = {};
/*!*************************************!*\
  !*** ./src/admin/shortcode/post.js ***!
  \*************************************/
__webpack_require__.r(__webpack_exports__);
/* harmony import */ var _post_scss__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ./post.scss */ "./src/admin/shortcode/post.scss");

window.copyBPbcAdminShortcode = id => {
  var input = document.querySelector('#bPbcAdminShortcode-' + id + ' input');
  var tooltip = document.querySelector('#bPbcAdminShortcode-' + id + ' .tooltip');
  input.select();
  input.setSelectionRange(0, 30);
  document.execCommand('copy');
  tooltip.innerHTML = wp.i18n.__('Copied Successfully!', 'b-chart');
  setTimeout(() => {
    tooltip.innerHTML = wp.i18n.__('Copy To Clipboard', 'b-chart');
  }, 1500);
};

// The list-table shortcode field carries data-bpbcb-copy="<post id>" instead of an inline onclick.
document.addEventListener('click', event => {
  const input = event.target.closest && event.target.closest('input[data-bpbcb-copy]');
  if (input) {
    window.copyBPbcAdminShortcode(input.getAttribute('data-bpbcb-copy'));
  }
});
/******/ })()
;
//# sourceMappingURL=admin-post.js.map